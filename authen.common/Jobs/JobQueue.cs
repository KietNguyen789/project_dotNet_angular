using System.Collections.Concurrent;
using System.Threading.Channels;

namespace authen.common.Jobs
{
    public static class JobStatus
    {
        public const string Pending = "pending";
        public const string Running = "running";
        public const string Done = "done";
        public const string Failed = "failed";
    }

    public sealed record JobFile(string FileName, string MimeType, byte[] Content);

    public sealed class JobInfo
    {
        public string Id { get; } = Guid.NewGuid().ToString("N");
        public required string OwnerId { get; init; }
        public string Status { get; internal set; } = JobStatus.Pending;
        public int Progress { get; internal set; }
        public string? Error { get; internal set; }
        public JobFile? File { get; internal set; }
        public DateTime CreatedAt { get; } = DateTime.UtcNow;
        internal DateTime? FinishedAt { get; set; }
        internal Func<IProgress<int>, CancellationToken, Task<JobFile>> Work { get; init; } = null!;
    }

    public interface IJobQueue
    {
        // Null when the queue is full: the caller answers "try again later" instead of piling up work.
        JobInfo? Enqueue(string ownerId, Func<IProgress<int>, CancellationToken, Task<JobFile>> work);

        // Only the owner can see a job; for anyone else it does not exist.
        JobInfo? Find(string id, string ownerId);
    }

    // In-memory queue: one web instance, short jobs. Results are kept for KeepResultFor, then dropped.
    // A job is lost if the process restarts; swap this class for a durable queue to change that.
    public sealed class InMemoryJobQueue : IJobQueue
    {
        public const int Capacity = 50;
        public static readonly TimeSpan KeepResultFor = TimeSpan.FromMinutes(15);

        private readonly ConcurrentDictionary<string, JobInfo> _jobs = new();
        private readonly Channel<JobInfo> _channel = Channel.CreateBounded<JobInfo>(Capacity);

        public JobInfo? Enqueue(string ownerId, Func<IProgress<int>, CancellationToken, Task<JobFile>> work)
        {
            RemoveExpired(DateTime.UtcNow);
            var job = new JobInfo { OwnerId = ownerId, Work = work };
            _jobs[job.Id] = job;
            if (_channel.Writer.TryWrite(job)) return job;

            _jobs.TryRemove(job.Id, out _);
            return null;
        }

        public JobInfo? Find(string id, string ownerId) =>
            _jobs.TryGetValue(id, out var job) && job.OwnerId == ownerId ? job : null;

        // Runs queued jobs one after the other until the application stops.
        public async Task ProcessAsync(Action<JobInfo, Exception> onError, CancellationToken token)
        {
            await foreach (var job in _channel.Reader.ReadAllAsync(token))
            {
                try
                {
                    job.Status = JobStatus.Running;
                    job.File = await job.Work(new ProgressWriter(job), token);
                    job.Progress = 100;
                    job.Status = JobStatus.Done;
                }
                catch (OperationCanceledException) when (token.IsCancellationRequested) { throw; }
                catch (Exception ex)
                {
                    // Details go to the log; the user gets a message without internals.
                    job.Error = "The job failed. Please try again.";
                    job.Status = JobStatus.Failed;
                    onError(job, ex);
                }
                finally
                {
                    job.FinishedAt = DateTime.UtcNow;
                }
            }
        }

        public void RemoveExpired(DateTime now)
        {
            foreach (var job in _jobs.Values)
                if (job.FinishedAt is { } finished && now - finished > KeepResultFor)
                    _jobs.TryRemove(job.Id, out _);
        }

        // Progress<T> posts to the thread pool and could report out of order; this writes directly.
        private sealed class ProgressWriter : IProgress<int>
        {
            private readonly JobInfo _job;
            public ProgressWriter(JobInfo job) => _job = job;
            public void Report(int value) => _job.Progress = Math.Clamp(value, 0, 99);
        }
    }
}
