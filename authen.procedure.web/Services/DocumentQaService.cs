using authen.procedure.data.Models;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Logging;
using System.Text;
using System.Text.RegularExpressions;

namespace authen.procedure.web.Services
{
    // Facade of "ask your documents": read the files, find the passages, let the model answer.
    // The text of a file is kept in memory, so only the first question about it has to read it.
    public sealed class DocumentQaService : IDisposable
    {
        public const int MaxTextLength = 500_000;
        private const int MaxPassages = 20;
        // Passages have no fixed length, but the prompt must: a model reads only so much at once.
        private const int MaxPromptLength = 7200;
        private const long MaxCachedCharacters = 20_000_000; // about 40 MB
        private static readonly Regex Citation = new(@"\[(\d{1,2})\]", RegexOptions.Compiled);

        private sealed record ReadDocument(IReadOnlyList<DocumentChunk> Chunks, string? Warning);

        private readonly ChatService _chat;
        private readonly ILogger<DocumentQaService> _logger;
        private readonly MemoryCache _cache = new(new MemoryCacheOptions { SizeLimit = MaxCachedCharacters });
        // Reading a large file needs much memory, so only a few are read at the same time.
        private readonly SemaphoreSlim _readers = new(2);

        public DocumentQaService(ChatService chat, ILogger<DocumentQaService> logger)
        {
            _chat = chat;
            _logger = logger;
        }

        // The caller passes only documents the user may read. An empty strAnswer means that
        // none of them contains text; arrWarnings says why.
        public async Task<DocumentAnswerDto> AskAsync(
            string question, string language, IReadOnlyList<DocumentHeader> documents,
            Func<string, CancellationToken, Task<byte[]?>> loadContent, CancellationToken token)
        {
            var result = new DocumentAnswerDto();
            var passages = await FindPassagesAsync(question, documents, loadContent, result.arrWarnings, token);
            if (passages.Count == 0) return result;

            var context = new ChatContext(question, language, Array.Empty<ChatTurn>(), Array.Empty<DocumentSummary>())
            {
                Passages = FitIntoPrompt(question, passages)
            };
            var answer = new StringBuilder();
            await foreach (var chunk in _chat.AskAsync(context, token))
            {
                answer.Append(chunk.Text);
                result.strSource = chunk.Source;
            }
            result.strAnswer = answer.ToString();
            result.arrSources = Sources(result.strAnswer, context.Passages);
            return result;
        }

        // Only finds the related sentences. The language model is not called, so nothing leaves the server.
        public async Task<DocumentSearchDto> SearchAsync(
            string question, IReadOnlyList<DocumentHeader> documents,
            Func<string, CancellationToken, Task<byte[]?>> loadContent, CancellationToken token)
        {
            var result = new DocumentSearchDto();
            var passages = await FindPassagesAsync(question, documents, loadContent, result.arrWarnings, token);
            result.arrSources = ToSources(DocumentSearch.KeepRelevantSentences(question, passages));
            return result;
        }

        private async Task<List<DocumentPassage>> FindPassagesAsync(
            string question, IReadOnlyList<DocumentHeader> documents,
            Func<string, CancellationToken, Task<byte[]?>> loadContent,
            List<DocumentWarningDto> warnings, CancellationToken token)
        {
            var passages = new List<DocumentPassage>();
            foreach (var document in documents)
            {
                var read = await ReadAsync(document, loadContent, token);
                passages.AddRange(read.Chunks.Select(c =>
                    new DocumentPassage(document.id, document.name, c.Location, c.Text, Heading: c.Heading)));
                if (read.Warning != null)
                    warnings.Add(new DocumentWarningDto { strDocName = document.name, strReason = read.Warning });
            }
            return DocumentSearch.FindBest(question, passages, MaxPassages);
        }

        // The best passages, whole, as long as there is room. Of a passage that does not fit, only the
        // related sentences are taken.
        private static List<DocumentPassage> FitIntoPrompt(string question, IReadOnlyList<DocumentPassage> passages)
        {
            var fitting = new List<DocumentPassage>();
            var left = MaxPromptLength;
            foreach (var passage in passages)
            {
                var fit = passage;
                if (fit.Text.Length > left)
                    fit = DocumentSearch.KeepRelevantSentences(question, new[] { passage }).FirstOrDefault() ?? passage;
                if (fit.Text.Length > left)
                {
                    if (fitting.Count > 0) break;
                    fit = fit with { Text = fit.Text[..left] };
                }
                fitting.Add(fit);
                left -= fit.Text.Length;
            }
            return fitting;
        }

        private static List<DocumentSourceDto> ToSources(IEnumerable<DocumentPassage> passages) =>
            passages.Select((p, i) => new DocumentSourceDto
            {
                intNumber = i + 1,
                strDocId = p.DocId,
                strDocName = p.DocName,
                strLocation = p.Location,
                strHeading = p.Heading,
                strText = p.Text
            }).ToList();

        // The passages the answer names, or all of them when it names none.
        private static List<DocumentSourceDto> Sources(string answer, IReadOnlyList<DocumentPassage> passages)
        {
            var cited = Citation.Matches(answer).Select(m => int.Parse(m.Groups[1].Value)).ToHashSet();
            var sources = ToSources(passages);
            var named = sources.Where(s => cited.Contains(s.intNumber)).ToList();
            return named.Count > 0 ? named : sources;
        }

        private async Task<ReadDocument> ReadAsync(
            DocumentHeader document, Func<string, CancellationToken, Task<byte[]?>> loadContent, CancellationToken token)
        {
            if (!DocumentReaders.All.TryGetValue(document.extension, out var reader))
                return Unread($"Files of type .{document.extension} cannot be read.");

            // A changed document has a new updatedAt, so an old text is never used for it.
            var key = (document.id, document.updatedAt);
            if (_cache.TryGetValue(key, out ReadDocument? cached)) return cached!;

            await _readers.WaitAsync(token);
            try
            {
                var content = await loadContent(document.id, token);
                if (content == null || content.Length == 0) return Unread("The document is empty.");

                var read = await Task.Run(() => Extract(reader, content, token), token);
                _cache.Set(key, read, new MemoryCacheEntryOptions
                {
                    Size = 100 + read.Chunks.Sum(c => c.Text.Length + c.Heading.Length),
                    SlidingExpiration = TimeSpan.FromMinutes(30)
                });
                return read;
            }
            finally
            {
                _readers.Release();
            }
        }

        private ReadDocument Extract(IDocumentReader reader, byte[] content, CancellationToken token)
        {
            var lines = new List<DocumentLine>();
            var left = MaxTextLength;
            string? warning = null;
            try
            {
                foreach (var line in reader.Read(content))
                {
                    token.ThrowIfCancellationRequested();
                    if (line.Text.Length > left)
                    {
                        warning = $"Only the first {MaxTextLength} characters were read.";
                        break;
                    }
                    left -= line.Text.Length;
                    lines.Add(line);
                }
            }
            // The libraries throw many kinds of exceptions for a damaged file.
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                _logger.LogWarning(ex, "The text of a .{Extension} document could not be read", reader.Extension);
                return Unread("The file cannot be read. It may be damaged or protected by a password.");
            }
            var chunks = DocumentChunker.Split(lines);
            return chunks.Count > 0
                ? new ReadDocument(chunks, warning)
                : Unread("The file contains no text. It may be a scan.");
        }

        private static ReadDocument Unread(string reason) => new(Array.Empty<DocumentChunk>(), reason);

        public void Dispose()
        {
            _cache.Dispose();
            _readers.Dispose();
        }
    }
}
