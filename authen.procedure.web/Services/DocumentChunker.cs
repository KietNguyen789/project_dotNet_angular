namespace authen.procedure.web.Services
{
    // Level: 0 = content, 1 = largest heading, 2 = the next one, and so on.
    public sealed record DocumentLine(string Location, string Text, int Level = 0);

    // Heading: the path from the largest heading to the smallest, "Chương I > Điều 3. Giá thuê".
    public sealed record DocumentChunk(string Heading, string Location, string Text);

    // Cuts a document along its own structure: a chunk is the smallest section together with all
    // of its content, whatever its length. Without headings, every paragraph or table row is a chunk.
    public static class DocumentChunker
    {
        public const string PathSeparator = " > ";

        public static List<DocumentChunk> Split(IEnumerable<DocumentLine> source)
        {
            var lines = KeepOnlyRealHeadings(SplitHeadings(JoinHeadings(source)));
            if (lines.All(l => l.Level == 0))
                return lines.Select(l => new DocumentChunk("", l.Location, l.Text)).ToList();

            var chunks = new List<DocumentChunk>();
            var path = new List<DocumentLine>();
            var content = new List<DocumentLine>();
            foreach (var line in lines)
            {
                if (line.Level == 0)
                {
                    content.Add(line);
                    continue;
                }
                Close();
                // A heading ends every section that is not larger than itself.
                path.RemoveAll(h => h.Level >= line.Level);
                path.Add(line);
            }
            Close();
            return chunks;

            void Close()
            {
                if (content.Count == 0) return;
                var first = content[0].Location;
                var last = content[^1].Location;
                chunks.Add(new DocumentChunk(
                    string.Join(PathSeparator, path.Select(h => h.Text)),
                    first == last ? first : $"{first} - {last}",
                    string.Join('\n', content.Select(l => l.Text))));
                content.Clear();
            }
        }

        // A title can take two lines: "Chương I" and "QUY ĐỊNH CHUNG", or a long one that was wrapped.
        private static List<DocumentLine> JoinHeadings(IEnumerable<DocumentLine> source)
        {
            var lines = new List<DocumentLine>();
            foreach (var line in source)
            {
                if (string.IsNullOrWhiteSpace(line.Text)) continue;
                var previous = lines.Count > 0 ? lines[^1] : null;
                if (previous is { Level: > 0 } && line.Level > 0 && !HeadingRules.HasMarker(line.Text)
                    && (line.Level == previous.Level || HeadingRules.IsOnlyMarker(previous.Text))
                    && previous.Text.Length + line.Text.Length <= 2 * HeadingRules.MaxHeadingLength)
                    lines[^1] = previous with { Text = previous.Text + " " + line.Text };
                else
                    lines.Add(line);
            }
            return lines;
        }

        // "Điều 5. Bên B trả tiền điện, nước." has no title: "Điều 5" is the heading, the rest is content.
        private static List<DocumentLine> SplitHeadings(List<DocumentLine> lines) =>
            lines.SelectMany(line =>
            {
                if (line.Level == 0 || HeadingRules.LooksLikeHeading(line.Text)
                    || HeadingRules.KeywordLevel(line.Text, out var length) == 0) return new[] { line };
                var content = line.Text[length..].Trim();
                return content.Length == 0
                    ? new[] { line }
                    : new[] { line with { Text = line.Text[..length].Trim(' ', '.', ':') }, line with { Text = content, Level = 0 } };
            }).ToList();

        // A heading without anything below it is content of the section around it: the items of a
        // short list ("1. Tủ lạnh", "2. Máy giặt") or a table of contents.
        private static List<DocumentLine> KeepOnlyRealHeadings(List<DocumentLine> lines) =>
            lines.Select((line, i) =>
            {
                var hasContent = i + 1 < lines.Count && (lines[i + 1].Level == 0 || lines[i + 1].Level > line.Level);
                return line.Level > 0 && !hasContent ? line with { Level = 0 } : line;
            }).ToList();
    }
}
