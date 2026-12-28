using authen.procedure.data.Models;
using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;

namespace authen.procedure.web.Services
{
    // Finds the passages, and the sentences in them, that share the most telling words with a question.
    public static class DocumentSearch
    {
        // Lower = more sentences are kept.
        private const double MinShareOfBestScore = 0.6;
        private static readonly Regex SentenceEnd = new(
            @"(?<=\p{L}{3}\.|[%)""”]\.|[!?;…])\s+|(?<=[。！？])", RegexOptions.Compiled);
        // Without accents, as Terms returns them.
        private static readonly HashSet<string> FillerWords = new((
            "la gi nao bao nhieu may khi dau sao the ai co khong duoc va cua cho trong ve thi ma nhu cac nhung mot hay toi " +
            "a an the is are was what which who when where how much many does do of in on for to and or my i").Split(' '));

        // Best passages first. Passages without a match keep their order, so "summarise this
        // document" gets its beginning.
        public static List<DocumentPassage> FindBest(
            string question, IReadOnlyList<DocumentPassage> passages, int count)
        {
            // The name and the headings count too: "what does the lease say about ..."
            var scores = Measure(question, passages.Select(p => p.DocName + "\n" + p.Heading + "\n" + p.Text).ToList());
            // OrderByDescending is stable: equal scores stay in document order.
            return passages.Select((p, i) => p with { Score = scores[i].Bm25 })
                .OrderByDescending(p => p.Score)
                .Take(count)
                .ToList();
        }

        // Keeps only the sentences that answer to the question, best passage first. Two measures are
        // combined: BM25, which likes rare and repeated words, and coverage, the share of the
        // question's words a sentence has. BM25 alone also keeps a sentence for one rare word.
        public static List<DocumentPassage> KeepRelevantSentences(
            string question, IReadOnlyList<DocumentPassage> passages)
        {
            var sentences = passages
                .SelectMany((p, i) => SplitSentences(p.Text).Select(text => (Passage: i, p.DocId, Text: text)))
                // The same sentence can be there twice, for example on every page.
                .DistinctBy(s => (s.DocId, s.Text))
                .ToList();
            // With the smallest heading: under "Trách nhiệm của bên B" every sentence is about that.
            // The larger ones are left out, or a match with the chapter would keep all of its sentences.
            var scores = Measure(question, sentences
                .Select(s => passages[s.Passage].Heading.Split(DocumentChunker.PathSeparator)[^1] + "\n" + s.Text).ToList());
            var bestBm25 = scores.Select(s => s.Bm25).DefaultIfEmpty(0).Max();
            if (bestBm25 <= 0) return new List<DocumentPassage>();

            var rated = sentences
                .Select((s, i) => (s.Passage, s.DocId, s.Text, Score: (scores[i].Bm25 / bestBm25 + scores[i].Coverage) / 2))
                .ToList();
            var minimum = rated.Max(s => s.Score) * MinShareOfBestScore;
            var kept = rated.Where(s => s.Score >= minimum).ToList();

            return kept.GroupBy(s => s.Passage)
                .Select(g => passages[g.Key] with
                {
                    Text = string.Join('\n', g.Select(s => s.Text)),
                    Score = g.Max(s => s.Score)
                })
                .OrderByDescending(p => p.Score)
                .ToList();
        }

        // Every line is a paragraph or a table row. Dots after numbers and short words ("Điều 5.",
        // "TP.") do not end a sentence.
        public static IEnumerable<string> SplitSentences(string text) =>
            text.Split('\n').SelectMany(line => SentenceEnd.Split(line.Trim())).Where(s => s.Length > 0);

        // 1. context -> feature_extraction.text.TfidfVectorizer (ngram, idf) -> text -> vector + + BM25
        // 2. bi encoder + ANN: approximate KNN: exact
        // hybrid: RRF -> k docs

        // BM25 of each text, and the share of the question's words it has (rare words weigh more).
        private static (double Bm25, double Coverage)[] Measure(string question, IReadOnlyList<string> texts)
        {
            const double k1 = 1.2, b = 0.75;
            var wanted = QuestionTerms(question);
            var found = new Dictionary<string, int>[texts.Count];
            var lengths = new int[texts.Count];
            var textsWithTerm = new Dictionary<string, int>();
            for (var i = 0; i < texts.Count; i++)
            {
                found[i] = new Dictionary<string, int>();
                foreach (var term in Terms(texts[i]))
                {
                    lengths[i]++;
                    if (wanted.Contains(term)) found[i][term] = found[i].GetValueOrDefault(term) + 1;
                }
                foreach (var term in found[i].Keys)
                    textsWithTerm[term] = textsWithTerm.GetValueOrDefault(term) + 1;
            }

            var average = Math.Max(1, lengths.DefaultIfEmpty(0).Average());
            double Rarity(string term) =>
                Math.Log(1 + (texts.Count - textsWithTerm[term] + 0.5) / (textsWithTerm[term] + 0.5));
            var total = textsWithTerm.Keys.Sum(Rarity);
            return found.Select((terms, i) => (
                terms.Sum(t => Rarity(t.Key) * t.Value * (k1 + 1)
                    / (t.Value + k1 * (1 - b + b * lengths[i] / average))),
                total > 0 ? terms.Keys.Sum(Rarity) / total : 0)).ToArray();
        }

        // Without the words that are in every question, unless nothing else is left.
        private static HashSet<string> QuestionTerms(string question)
        {
            var terms = Terms(question).ToHashSet();
            var telling = terms.Where(t => !t.Split(' ').All(FillerWords.Contains)).ToHashSet();
            return telling.Count > 0 ? telling : terms;
        }

        // Words and pairs of neighbouring words, without case and accents: "Hợp đồng" and "hop dong"
        // are the same. The pairs matter for Vietnamese, where most words have two syllables.
        internal static IEnumerable<string> Terms(string text)
        {
            string? previous = null;
            foreach (var word in Words(text))
            {
                yield return word;
                if (previous != null) yield return previous + " " + word;
                previous = word;
            }
        }

        private static IEnumerable<string> Words(string text)
        {
            var word = new StringBuilder();
            foreach (var c in text.Normalize(NormalizationForm.FormD))
            {
                if (CharUnicodeInfo.GetUnicodeCategory(c) == UnicodeCategory.NonSpacingMark) continue;
                var isJapanese = c is >= '\u3040' and <= '\u30FF' or >= '\u3400' and <= '\u9FFF';
                if (char.IsLetterOrDigit(c) && !isJapanese)
                {
                    word.Append(c is 'đ' or 'Đ' ? 'd' : char.ToLowerInvariant(c));
                    continue;
                }
                if (word.Length > 0) { yield return word.ToString(); word.Clear(); }
                // Japanese has no spaces: each character is a word, and Terms adds the pairs.
                if (isJapanese) yield return c.ToString();
            }
            if (word.Length > 0) yield return word.ToString();
        }
    }
}
