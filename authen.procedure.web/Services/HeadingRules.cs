using System.Text.RegularExpressions;

namespace authen.procedure.web.Services
{
    // Finds out from the text alone whether a line is a heading, and how large. 1 is the largest,
    // 0 is not a heading. The order is the one of Vietnamese contracts and laws:
    // Phần > Chương > Mục > Điều > 1. > 1.1. The words of English and Japanese documents are known too.
    public static class HeadingRules
    {
        public const int MaxHeadingLength = 120;
        public const int CapitalsLevel = 1;
        public const int BoldLevel = 9;
        private const int FirstNumberLevel = 5;
        private const int LowestNumberLevel = 8;

        // After the number: the end of the line, a mark, or a word with a capital. So the reference
        // "Điều 5 và Điều 6 không áp dụng" at the start of a line is not a heading.
        private const string AfterNumber = @"(?=\s*$|\s*[.:\-–)]|\s+\p{Lu})";

        private static readonly (int Level, Regex Pattern)[] Keywords =
        {
            (1, Marker(@"(?i:phần\s+thứ\s+\p{L}+|(?:phần|part)\s+(?:[ivxlc]+|\d+))" + AfterNumber + @"|第[\d一二三四五六七八九十]+[編部]")),
            (2, Marker(@"(?i:(?:chương|chapter)\s+(?:[ivxlc]+|\d+))" + AfterNumber + @"|第[\d一二三四五六七八九十]+章")),
            (3, Marker(@"(?i:(?:mục|section)\s+(?:[ivxlc]+|\d+))" + AfterNumber + @"|第[\d一二三四五六七八九十]+節")),
            (4, Marker(@"(?i:(?:điều|article)\s+\d+)" + AfterNumber + @"|第[\d一二三四五六七八九十]+条"))
        };
        private static readonly Regex Roman = Marker(@"[IVX]{1,5}[.)](?=\s+\p{Lu})");
        private static readonly Regex Number = Marker(@"(?:\d{1,2}(?:\.\d{1,2})+[.)]?|\d{1,2}[.)])(?=\s+\p{Lu})");

        private static Regex Marker(string pattern) => new("^(?:" + pattern + ")[.:)]?", RegexOptions.Compiled);

        // "Chương II", "Điều 5.": certain enough to be a heading even when the text goes on.
        public static int KeywordLevel(string line, out int markerLength)
        {
            foreach (var (level, pattern) in Keywords)
            {
                var match = pattern.Match(line);
                if (!match.Success) continue;
                markerLength = match.Length;
                return level;
            }
            markerLength = 0;
            return 0;
        }

        // "II. Quy định", "1.2 Phạm vi", "PHỤ LỤC": only when the line is as short as a heading and
        // is not a sentence. Otherwise "1. Bên A trả tiền điện." would become a heading.
        public static int ShapeLevel(string line)
        {
            if (!LooksLikeHeading(line)) return 0;
            if (Roman.IsMatch(line)) return 3;
            var number = Number.Match(line);
            if (number.Success)
                return Math.Min(FirstNumberLevel + number.Value.TrimEnd('.', ')').Count(c => c == '.'), LowestNumberLevel);
            return IsCapitals(line) ? CapitalsLevel : 0;
        }

        public static bool LooksLikeHeading(string line) =>
            line.Length is > 0 and <= MaxHeadingLength && !line.Contains(" | ") && !".;,!?。…".Contains(line[^1]);

        public static bool HasMarker(string line) =>
            KeywordLevel(line, out _) > 0 || Roman.IsMatch(line) || Number.IsMatch(line);

        // "Chương I" alone on a line: its title is on the next one.
        public static bool IsOnlyMarker(string line) =>
            KeywordLevel(line, out var length) > 0 && line[length..].Trim().Length == 0;

        private static bool IsCapitals(string line) =>
            line.Count(char.IsUpper) >= 4 && !line.Any(char.IsLower);
    }
}
