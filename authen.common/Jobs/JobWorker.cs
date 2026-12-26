using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace authen.common.Jobs
{
    public sealed class JobWorker : BackgroundService
    {
        private readonly InMemoryJobQueue _queue;
        private readonly ILogger<JobWorker> _logger;

        public JobWorker(InMemoryJobQueue queue, ILogger<JobWorker> logger)
        {
            _queue = queue;
            _logger = logger;
        }

        protected override Task ExecuteAsync(CancellationToken stoppingToken) =>
            _queue.ProcessAsync((job, ex) => _logger.LogError(ex, "Job {JobId} failed", job.Id), stoppingToken);
    }
}
