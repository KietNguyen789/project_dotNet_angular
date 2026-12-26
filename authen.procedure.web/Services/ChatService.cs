using Microsoft.Extensions.Logging;
using System.Runtime.CompilerServices;

namespace authen.procedure.web.Services
{
    public sealed record ChatChunk(string Source, string Text)
    {
        public const string Model = "model";
        public const string Rules = "rules";
    }

    // Facade over the responders: asks the model first, answers with the rules when the model
    // is unreachable. After a failure the model is left alone for a while (circuit breaker),
    // so users do not wait for a timeout on every question.
    public sealed class ChatService
    {
        private readonly IChatResponder _model;
        private readonly IChatResponder _rules;
        private readonly ILogger<ChatService> _logger;
        private readonly TimeSpan _firstAnswerTimeout;
        private readonly TimeSpan _breakTime;
        private long _closedUntilTicks;

        public ChatService(IChatResponder model, IChatResponder rules, ILogger<ChatService> logger,
            TimeSpan? firstAnswerTimeout = null, TimeSpan? breakTime = null)
        {
            _model = model;
            _rules = rules;
            _logger = logger;
            _firstAnswerTimeout = firstAnswerTimeout ?? TimeSpan.FromSeconds(20);
            _breakTime = breakTime ?? TimeSpan.FromMinutes(1);
        }

        public async IAsyncEnumerable<ChatChunk> AskAsync(
            ChatContext context, [EnumeratorCancellation] CancellationToken token)
        {
            if (DateTime.UtcNow.Ticks >= Interlocked.Read(ref _closedUntilTicks))
            {
                using var timeout = CancellationTokenSource.CreateLinkedTokenSource(token);
                timeout.CancelAfter(_firstAnswerTimeout);
                await using var parts = _model.AnswerAsync(context, timeout.Token).GetAsyncEnumerator(timeout.Token);

                var answered = false;
                while (true)
                {
                    bool more;
                    try
                    {
                        more = await parts.MoveNextAsync();
                    }
                    catch (Exception ex) when (!token.IsCancellationRequested)
                    {
                        _logger.LogWarning(ex, "The language model did not answer");
                        Interlocked.Exchange(ref _closedUntilTicks, DateTime.UtcNow.Add(_breakTime).Ticks);
                        // Half an answer is already on screen: end it instead of mixing two answers.
                        if (answered) yield break;
                        break;
                    }
                    if (!more)
                    {
                        if (answered) yield break;
                        break; // an empty answer is not an answer
                    }
                    if (!answered)
                    {
                        answered = true;
                        timeout.CancelAfter(Timeout.InfiniteTimeSpan);
                    }
                    yield return new ChatChunk(ChatChunk.Model, parts.Current);
                }
            }

            await foreach (var text in _rules.AnswerAsync(context, token))
                yield return new ChatChunk(ChatChunk.Rules, text);
        }
    }
}
