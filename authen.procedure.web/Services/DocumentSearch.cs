using authen.procedure.data.Models;
using SixLabors.Fonts.WellKnownIds;
using System.Globalization;
using System.Runtime.Intrinsics.Arm;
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
            if (passages.Count == 0 || count <= 0)
                return new List<DocumentPassage>();

            // Lấy đủ ứng viên (hoặc toàn bộ nếu cần chấm đủ mọi passage)
            var scores = Measure(question, passages);
            var scoreByIndex = scores.ToDictionary(s => s.DocId, s => s.Score);

            // OrderByDescending is stable: equal scores stay in document order.
            return passages
                .Select((p, i) => p with { Score = scoreByIndex.GetValueOrDefault(i, 0.0) })
                .OrderByDescending(p => p.Score)
                .Take(count)
                .ToList();
        }

        private class IndexIdDoc
        {
            public string DocId { get; set; }
            public int Index { get; set; }
            public string Heading { get; set; }
            public string Text { get; set; }
            public DateTime? updatedAt { get; set; }
        }

        private static List<SearchHit> Measure(string question, IReadOnlyList<DocumentPassage> passages)
        {
            var docs = passages.Select(p => p.DocName + "\n" + p.Heading + "\n" + p.Text).ToList();
            var IdsDoc = passages.Select((p, idx) => new IndexIdDoc
            {
                DocId = p.DocId,
                Index = idx,
                Heading = p.Heading,
                Text = p.Text,
                updatedAt = p.updatedAt,
            });
            return HybridSearchPipeline.SearchHybrid(question, docs, IdsDoc.ToDictionary(
                d => d.Index,
                d => new DocumentMeta(
                    d.Index,
                    d.Heading,
                    d.Text,
                    d.updatedAt,
                    IsPinned: false
                )
            ));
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
            var scores = MeasureBM25(question, sentences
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

        // 1. context -> feature_extraction.text.TfidfVectorizer (ngram, idf) -> text -> vector + BM25
        // 2. bi encoder + ANN: approximate KNN: exact
        // hybrid: RRF -> k docs

        // private static List<string> Tokenize(string text)
        // {
        //     if (string.IsNullOrWhiteSpace(text)) return [];
        //     return Regex.Matches(text.ToLowerInvariant(), @"[\p{L}\p{N}_-]+")
        //         .Select(m => m.Value)
        //         .Where(t => t.Length > 1)
        //         .ToList();
        // }

        public sealed record SearchHit(int DocId, double Score);

        public sealed record DocumentMeta(
            int DocId,
            string Title,
            string Text,
            DateTime? UpdatedAt,
            bool IsPinned = false
        );


        public static class HybridSearchPipeline
        {
            public static List<SearchHit> SearchHybrid(
                string query,
                IReadOnlyList<string> docs,
                IReadOnlyDictionary<int, DocumentMeta>? docsById = null,
                int topK = 5,
                int rrfK = 60,
                double weightTfidf = 1.0,
                double weightBm25 = 1.0)
            {
                // 1. Nhánh TF-IDF + Exact KNN -> List<(int Index, double Score)>
                List<(int Index, double Score)> tfidfTop = find_top_doc(docs, query, topK: Math.Max(topK, 10));
                var tfidfHits = tfidfTop
                    .Select(x => new SearchHit(x.Index, x.Score))
                    .ToList();

                // 2. Nhánh BM25 -> (double Bm25, double Coverage)[]
                (double Bm25, double Coverage)[] bm25Scores = MeasureBM25(query, docs);
                var bm25Hits = bm25Scores
                    .Select((val, idx) => new SearchHit(idx, val.Bm25))
                    .Where(h => h.Score > 0)
                    .OrderByDescending(h => h.Score)
                    .ThenBy(h => h.DocId)
                    .Take(Math.Max(topK * 3, 20))
                    .ToList();

                // 3. Join 2 nhánh bằng RRF
                List<SearchHit> fused = FuseRrf(tfidfHits, bm25Hits, rrfK, weightTfidf, weightBm25);

                // 4. Rule-based Reranking -> Top-K
                return docsById is null
                    ? fused.Take(topK).ToList()
                    : RerankWithRules(fused, docsById, query, topK);
            }

            public static List<SearchHit> FuseRrf(
                IReadOnlyList<SearchHit> tfidfResults,
                IReadOnlyList<SearchHit> bm25Results,
                int k = 60,
                double weightTfidf = 1.0,
                double weightBm25 = 1.0)
            {
                var scores = new Dictionary<int, double>();

                void Accumulate(IReadOnlyList<SearchHit> list, double weight)
                {
                    var ranked = list
                        .OrderByDescending(x => x.Score)
                        .ThenBy(x => x.DocId)
                        .ToList();

                    for (int i = 0; i < ranked.Count; i++)
                    {
                        int docId = ranked[i].DocId;
                        int rank = i + 1;
                        scores[docId] = scores.GetValueOrDefault(docId) + weight / (k + rank);
                    }
                }

                Accumulate(tfidfResults, weightTfidf);
                Accumulate(bm25Results, weightBm25);

                return scores
                    .Select(kv => new SearchHit(kv.Key, kv.Value))
                    .OrderByDescending(x => x.Score)
                    .ThenBy(x => x.DocId)
                    .ToList();
            }

            public static List<SearchHit> RerankWithRules(
                IReadOnlyList<SearchHit> fusedResults,
                IReadOnlyDictionary<int, DocumentMeta> docsById,
                string query,
                int topK)
            {
                var queryTerms = query
                    .ToLowerInvariant()
                    .Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries)
                    .Distinct()
                    .ToArray();

                var reranked = new List<SearchHit>(fusedResults.Count);

                foreach (var hit in fusedResults)
                {
                    double score = hit.Score;

                    if (docsById.TryGetValue(hit.DocId, out var meta))
                    {
                        if (meta.IsPinned)
                            score += 0.05;

                        string titleLower = meta.Title.ToLowerInvariant();
                        int titleMatches = queryTerms.Count(t => titleLower.Contains(t));
                        score += titleMatches * 0.015;

                        if (meta.UpdatedAt is { } updatedAt)
                        {
                            double ageDays = Math.Max(0, (DateTime.UtcNow - updatedAt).TotalDays);
                            if (ageDays < 30)
                                score += 0.01;
                        }
                    }

                    reranked.Add(new SearchHit(hit.DocId, score));
                }

                return reranked
                    .OrderByDescending(x => x.Score)
                    .ThenBy(x => x.DocId)
                    .Take(topK)
                    .ToList();
            }
        }

        // BM25 of each text, and the share of the question's words it has (rare words weigh more).
        private static (double Bm25, double Coverage)[] MeasureBM25(string question, IReadOnlyList<string> texts)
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

        private static List<(int Index, double Score)> find_top_doc(IReadOnlyList<string> docs, string query, int topK)
        {
            // 1. Fit vocabulary và IDF
            var vectorizer = new TfidfVectorizerMini(
                ngramRange: (1, 2)
            );

            vectorizer.Fit(docs);

            // 2. Transform docs
            CsrMatrix documentMatrix =
                vectorizer.Transform(docs);

            // 3. Transform query bằng cùng vocabulary và IDF
            CsrMatrix queryMatrix =
                vectorizer.Transform(new[]
                {
                       query
                });

            // 4. Exact KNN
            var knn = new TfidfKnn(documentMatrix);

            return knn.Search(queryMatrix, topK: topK);
        }

        public static double SparseCosineSimilarity(
         CsrMatrix matrix,
         int rowA,
         CsrMatrix queryMatrix,
         int rowB)
        {
            int startA = matrix.RowPointers[rowA];
            int endA = matrix.RowPointers[rowA + 1];

            int startB = queryMatrix.RowPointers[rowB];
            int endB = queryMatrix.RowPointers[rowB + 1];

            double dot = 0;
            double normA = 0;
            double normB = 0;

            int i = startA;
            int j = startB;

            while (i < endA && j < endB)
            {
                int colA = matrix.ColIndices[i];
                int colB = queryMatrix.ColIndices[j];

                if (colA == colB)
                {
                    double a = matrix.Values[i];
                    double b = queryMatrix.Values[j];

                    dot += a * b;
                    normA += a * a;
                    normB += b * b;

                    i++;
                    j++;
                }
                else if (colA < colB)
                {
                    normA += matrix.Values[i] * matrix.Values[i];
                    i++;
                }
                else
                {
                    normB += queryMatrix.Values[j] *
                             queryMatrix.Values[j];
                    j++;
                }
            }

            while (i < endA)
            {
                normA += matrix.Values[i] * matrix.Values[i];
                i++;
            }

            while (j < endB)
            {
                normB += queryMatrix.Values[j] *
                         queryMatrix.Values[j];
                j++;
            }

            if (normA == 0 || normB == 0)
                return 0;

            return dot / (Math.Sqrt(normA) * Math.Sqrt(normB));
        }

        public class TfidfKnn
        {
            private readonly CsrMatrix _documentMatrix;

            public TfidfKnn(CsrMatrix documentMatrix)
            {
                _documentMatrix = documentMatrix;
            }

            public List<(int Index, double Score)> Search(
                CsrMatrix queryMatrix,
                int topK = 5)
            {
                if (queryMatrix.Rows != 1)
                    throw new ArgumentException(
                        "Query must contain exactly one row."
                    );

                if (queryMatrix.Cols != _documentMatrix.Cols)
                    throw new ArgumentException(
                        "Vocabulary dimensions must match."
                    );

                var results = new List<(int Index, double Score)>();

                for (int i = 0; i < _documentMatrix.Rows; i++)
                {
                    double score = SparseCosineSimilarity(
                        _documentMatrix,
                        i,
                        queryMatrix,
                        0
                    );

                    results.Add((i, score));
                }

                return results
                    .OrderByDescending(x => x.Score)
                    .Take(topK)
                    .ToList();
            }


        }

        public sealed class CsrMatrix
        {
            public int Rows { get; }
            public int Cols { get; }
            public double[] Values { get; }
            public int[] ColIndices { get; }
            public int[] RowPointers { get; }

            public CsrMatrix(int rows, int cols, double[] values, int[] colIndices, int[] rowPointers)
            {
                Rows = rows;
                Cols = cols;
                Values = values;
                ColIndices = colIndices;
                RowPointers = rowPointers;
            }
        }

        public class TfidfVectorizerMini : CountVectorizerMini
        {
            public double[]? Idf { get; private set; }
            public CsrMatrix? TfidfTd { get; private set; }

            public TfidfVectorizerMini(
                (int MinN, int MaxN)? ngramRange = null,
                int minDf = 1,
                int? maxFeatures = null,
                Func<string, List<string>>? tokenizer = null)
                : base(ngramRange, minDf, maxFeatures, tokenizer)
            {
            }

            public new TfidfVectorizerMini Fit(IReadOnlyList<string> docs)
            {
                base.Fit(docs);

                CsrMatrix tfTd = base.Transform(docs);
                int vocabSize = tfTd.Cols;
                int nDocs = docs.Count;

                // df_t = số tài liệu có xuất hiện từ (giá trị > 0 theo từng cột)
                var dfT = new int[vocabSize];
                for (int i = 0; i < tfTd.Rows; i++)
                {
                    int start = tfTd.RowPointers[i];
                    int end = tfTd.RowPointers[i + 1];

                    // Tránh đếm trùng nếu ColIndices chưa gộp theo cột
                    var seenColsInDoc = new HashSet<int>();
                    for (int idx = start; idx < end; idx++)
                    {
                        if (tfTd.Values[idx] > 0)
                        {
                            seenColsInDoc.Add(tfTd.ColIndices[idx]);
                        }
                    }

                    foreach (int col in seenColsInDoc)
                    {
                        dfT[col]++;
                    }
                }

                // idf = log((1 + n) / (1 + df_t)) + 1
                Idf = new double[vocabSize];
                for (int col = 0; col < vocabSize; col++)
                {
                    Idf[col] = Math.Log((1.0 + nDocs) / (1.0 + dfT[col])) + 1.0;
                }

                return this;
            }

            public new CsrMatrix Transform(IReadOnlyList<string> docs)
            {
                if (Idf is null)
                {
                    throw new InvalidOperationException("Cần gọi Fit trước khi Transform.");
                }

                CsrMatrix tfTd = base.Transform(docs);
                int rows = tfTd.Rows;
                int cols = tfTd.Cols;

                var scaledValues = new double[tfTd.Values.Length];
                var rowPointers = (int[])tfTd.RowPointers.Clone();
                var colIndices = (int[])tfTd.ColIndices.Clone();

                // 1. Nhân counts * idf và tính chuẩn L2 cho từng hàng
                for (int i = 0; i < rows; i++)
                {
                    int start = rowPointers[i];
                    int end = rowPointers[i + 1];

                    double sumSq = 0.0;
                    for (int idx = start; idx < end; idx++)
                    {
                        int col = colIndices[idx];
                        double val = tfTd.Values[idx] * Idf[col];
                        scaledValues[idx] = val;
                        sumSq += val * val;
                    }

                    double norm = Math.Sqrt(sumSq);
                    if (norm == 0.0)
                    {
                        norm = 1.0; // tránh chia 0
                    }

                    // 2. Chuẩn hóa L2 từng hàng
                    double invNorm = 1.0 / norm;
                    for (int idx = start; idx < end; idx++)
                    {
                        scaledValues[idx] *= invNorm;
                    }
                }

                var result = new CsrMatrix(rows, cols, scaledValues, colIndices, rowPointers);
                TfidfTd = result;
                return result;
            }
        }


        public class CountVectorizerMini
        {
            private readonly (int MinN, int MaxN) _ngramRange;
            private readonly int _minDf;
            private readonly int? _maxFeatures;
            private readonly Func<string, List<string>> _tokenizer;

            private List<Dictionary<string, int>>? _counters;
            public Dictionary<string, int> Vocabulary { get; private set; } = new();

            public CountVectorizerMini(
                (int MinN, int MaxN)? ngramRange = null,
                int minDf = 1,
                int? maxFeatures = null,
                Func<string, List<string>>? tokenizer = null)
            {
                _ngramRange = ngramRange ?? (1, 1);
                _minDf = minDf;
                _maxFeatures = maxFeatures;
                _tokenizer = tokenizer ?? DefaultTokenizer;
            }

            private static List<string> DefaultTokenizer(string doc) =>
                doc.Split(' ', StringSplitOptions.RemoveEmptyEntries).ToList();

            private List<string> Ngrams(IReadOnlyList<string> tokens)
            {
                // Sinh n-gram nối bằng dấu cách, cho n trong ngram_range
                var (minN, maxN) = _ngramRange;
                var results = new List<string>();
                int length = tokens.Count;

                for (int n = minN; n <= maxN; n++)
                {
                    for (int i = 0; i <= length - n; i++)
                    {
                        results.Add(string.Join(" ", tokens.Skip(i).Take(n)));
                    }
                }

                return results;
            }

            private static Dictionary<string, int> BuildCounter(IEnumerable<string> items)
            {
                var counter = new Dictionary<string, int>();
                foreach (var item in items)
                {
                    counter[item] = counter.GetValueOrDefault(item) + 1;
                }
                return counter;
            }

            public CountVectorizerMini Fit(IReadOnlyList<string> docs)
            {
                _counters = docs
                    .Select(doc => BuildCounter(Ngrams(_tokenizer(doc))))
                    .ToList();

                // 1. df = số doc chứa từ
                var df = new Dictionary<string, int>();
                foreach (var c in _counters)
                {
                    foreach (var word in c.Keys)
                    {
                        df[word] = df.GetValueOrDefault(word) + 1;
                    }
                }

                // 2. Lọc min_df (lặp trên bản sao key)
                foreach (var word in df.Keys.ToList())
                {
                    if (df[word] < _minDf)
                    {
                        df.Remove(word);
                    }
                }

                // 3. Cắt max_features (giảm dần theo df, rồi tăng dần theo từ)
                IEnumerable<string> selectedWords;
                if (_maxFeatures.HasValue)
                {
                    selectedWords = df
                        .OrderByDescending(kv => kv.Value)
                        .ThenBy(kv => kv.Key, StringComparer.Ordinal)
                        .Take(_maxFeatures.Value)
                        .Select(kv => kv.Key);
                }
                else
                {
                    selectedWords = df.Keys;
                }

                // 4. Sắp chữ cái + đánh index
                var sortedVocab = selectedWords
                    .OrderBy(w => w, StringComparer.Ordinal)
                    .ToList();

                Vocabulary = new Dictionary<string, int>(sortedVocab.Count);
                for (int i = 0; i < sortedVocab.Count; i++)
                {
                    Vocabulary[sortedVocab[i]] = i;
                }

                return this;
            }

            public CsrMatrix Transform(IReadOnlyList<string> docs)
            {
                int numDocs = docs.Count;
                int numFeatures = Vocabulary.Count;

                var counters = docs
                    .Select(doc => BuildCounter(Ngrams(_tokenizer(doc))))
                    .ToList();

                // 5. Chỉ lưu ô khác 0 theo chuẩn CSR (values, colIndices, rowPointers)
                var values = new List<double>();
                var colIndices = new List<int>();
                var rowPointers = new int[numDocs + 1];

                for (int i = 0; i < numDocs; i++)
                {
                    // Sắp xếp theo col index để đúng thứ tự chuẩn CSR
                    var entries = counters[i]
                        .Where(kv => Vocabulary.ContainsKey(kv.Key))
                        .Select(kv => (Col: Vocabulary[kv.Key], Count: (double)kv.Value))
                        .OrderBy(e => e.Col);

                    foreach (var entry in entries)
                    {
                        values.Add(entry.Count);
                        colIndices.Add(entry.Col);
                    }

                    rowPointers[i + 1] = values.Count;
                }

                return new CsrMatrix(
                    rows: numDocs,
                    cols: numFeatures,
                    values: values.ToArray(),
                    colIndices: colIndices.ToArray(),
                    rowPointers: rowPointers
                );
            }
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
