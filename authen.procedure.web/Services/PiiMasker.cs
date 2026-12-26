using System.Text;
using System.Text.RegularExpressions;

namespace authen.procedure.web.Services
{
    // Replaces e-mail addresses and phone numbers with codes such as [PII_1] before a text goes to
    // the model, and puts them back in the answer. One instance per conversation turn.
    public sealed class PiiMasker
    {
        private static readonly Regex Sensitive = new(
            @"[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}|(?<![\w.\-/])\+?\d(?:[ .\-]?\d){8,13}(?![\w\-/])",
            RegexOptions.Compiled);
        private static readonly Regex Code = new(@"\[PII_\d+\]", RegexOptions.Compiled);
        private const int LongestCode = 12;

        private readonly Dictionary<string, string> _codeByValue = new();
        private readonly Dictionary<string, string> _valueByCode = new();

        public string Mask(string text) => Sensitive.Replace(text, match =>
        {
            if (_codeByValue.TryGetValue(match.Value, out var known)) return known;
            var code = $"[PII_{_codeByValue.Count + 1}]";
            _codeByValue[match.Value] = code;
            _valueByCode[code] = match.Value;
            return code;
        });

        public string Unmask(string text) =>
            Code.Replace(text, match => _valueByCode.GetValueOrDefault(match.Value, match.Value));

        // A code can be cut between two parts of a streamed answer ("[PI" + "I_1]"), so an unfinished
        // "[" is held back until the rest arrives.
        public async IAsyncEnumerable<string> UnmaskStream(IAsyncEnumerable<string> parts)
        {
            var pending = new StringBuilder();
            await foreach (var part in parts)
            {
                pending.Append(part);
                var text = pending.ToString();
                var open = text.LastIndexOf('[');
                var hold = open >= 0 && text.IndexOf(']', open) < 0 && text.Length - open <= LongestCode;
                var ready = hold ? text[..open] : text;
                pending.Clear();
                if (hold) pending.Append(text, open, text.Length - open);
                if (ready.Length > 0) yield return Unmask(ready);
            }
            if (pending.Length > 0) yield return Unmask(pending.ToString());
        }
    }
}
