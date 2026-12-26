using authen.common.Jobs;
using Xunit;

namespace authen.tests
{
    public class JobQueueTests
    {
        private static readonly JobFile File = new("a.xlsx", "x", new byte[] { 1 });

        private static async Task RunUntil(InMemoryJobQueue queue, Func<bool> done)
        {
            using var stop = new CancellationTokenSource(TimeSpan.FromSeconds(5));
            var worker = queue.ProcessAsync((_, _) => { }, stop.Token);
            while (!done()) await Task.Delay(5, stop.Token);
            stop.Cancel();
            await Assert.ThrowsAnyAsync<OperationCanceledException>(() => worker);
        }

        [Fact]
        public async Task Job_runs_and_keeps_its_file()
        {
            var queue = new InMemoryJobQueue();
            var job = queue.Enqueue("me", (p, _) => { p.Report(40); return Task.FromResult(File); })!;
            Assert.Equal(JobStatus.Pending, job.Status);
            await RunUntil(queue, () => job.Status == JobStatus.Done);
            Assert.Equal(100, job.Progress);
            Assert.Same(File, queue.Find(job.Id, "me")!.File);
        }

        [Fact]
        public async Task Failed_job_hides_details_and_the_next_one_still_runs()
        {
            var queue = new InMemoryJobQueue();
            var bad = queue.Enqueue("me", (_, _) => throw new InvalidOperationException("secret detail"))!;
            var good = queue.Enqueue("me", (_, _) => Task.FromResult(File))!;
            await RunUntil(queue, () => good.Status == JobStatus.Done);
            Assert.Equal(JobStatus.Failed, bad.Status);
            Assert.DoesNotContain("secret", bad.Error);
        }

        [Fact]
        public void Another_user_cannot_see_the_job()
        {
            var queue = new InMemoryJobQueue();
            var job = queue.Enqueue("me", (_, _) => Task.FromResult(File))!;
            Assert.Null(queue.Find(job.Id, "someone-else"));
        }

        [Fact]
        public void Full_queue_refuses_new_work()
        {
            var queue = new InMemoryJobQueue();
            for (var i = 0; i < InMemoryJobQueue.Capacity; i++)
                Assert.NotNull(queue.Enqueue("me", (_, _) => Task.FromResult(File)));
            Assert.Null(queue.Enqueue("me", (_, _) => Task.FromResult(File)));
        }

        [Fact]
        public async Task Old_results_are_dropped()
        {
            var queue = new InMemoryJobQueue();
            var job = queue.Enqueue("me", (_, _) => Task.FromResult(File))!;
            await RunUntil(queue, () => job.Status == JobStatus.Done);
            queue.RemoveExpired(DateTime.UtcNow);
            Assert.NotNull(queue.Find(job.Id, "me"));
            queue.RemoveExpired(DateTime.UtcNow + InMemoryJobQueue.KeepResultFor + TimeSpan.FromMinutes(1));
            Assert.Null(queue.Find(job.Id, "me"));
        }
    }
}
