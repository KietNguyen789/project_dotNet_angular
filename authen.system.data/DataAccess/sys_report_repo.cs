using authen.Database.Mongodb.Collection;
using authen.Database.System;
using authen.system.data.Models;
using MongoDB.Driver;

namespace authen.system.data.DataAccess
{
    public class sys_report_repo
    {
        public const int MonthCount = 12;
        private readonly MongoDBContext _context;
        public sys_report_repo(MongoDBContext context) => _context = context;

        public async Task<AnalyticsDto> GetAnalytics(DateTime now)
        {
            var created = await _context.sys_user_col.Find(_ => true).Project(u => u.createdAt).ToListAsync();
            var statuses = await _context.procedureDoc_col.Aggregate()
                .Group(d => d.status, g => new NameCount { name = g.Key, count = g.Count() })
                .ToListAsync();
            return new AnalyticsDto { signUpsByMonth = CountByMonth(created, now), documentsByStatus = statuses };
        }

        // The last 12 months including the current one; months without sign-ups count as 0.
        public static List<NameCount> CountByMonth(IEnumerable<DateTime> dates, DateTime now)
        {
            var counts = dates.GroupBy(d => (d.Year, d.Month)).ToDictionary(g => g.Key, g => g.Count());
            var first = new DateTime(now.Year, now.Month, 1).AddMonths(1 - MonthCount);
            return Enumerable.Range(0, MonthCount)
                .Select(i => first.AddMonths(i))
                .Select(m => new NameCount
                {
                    name = m.ToString("yyyy-MM"),
                    count = counts.GetValueOrDefault((m.Year, m.Month))
                })
                .ToList();
        }

        public async Task<HashSet<string>> GetExistingEmails(IReadOnlyCollection<string> emails)
        {
            var found = await _context.sys_user_col
                .Find(Builders<User>.Filter.In(u => u.email, emails)).Project(u => u.email).ToListAsync();
            return found.OfType<string>().ToHashSet(StringComparer.OrdinalIgnoreCase);
        }

        public Task InsertUsers(IEnumerable<User> users) => _context.sys_user_col.InsertManyAsync(users);
    }
}
