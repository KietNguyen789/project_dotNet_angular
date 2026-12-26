using authen.Database.System;
using MongoDB.Driver;
using Xunit;

namespace authen.tests
{
    // The driver translates LINQ to MongoDB when a query is built. Building the text needs no server,
    // so an expression the driver cannot translate fails here instead of in production.
    public class QueryTranslationTests
    {
        private static readonly IMongoDatabase Database =
            new MongoClient("mongodb://127.0.0.1:1").GetDatabase("test");

        [Fact]
        public void Documents_are_grouped_by_status_on_the_server()
        {
            var text = Database.GetCollection<ProcedureDoc>("ProcedureDocs").Aggregate()
                .Group(d => d.status, g => new { name = g.Key, count = g.Count() }).ToString();
            Assert.Contains("$group", text);
            Assert.Contains("$status", text);
        }

        [Fact]
        public void Document_summary_never_loads_the_file()
        {
            var text = Database.GetCollection<ProcedureDoc>("ProcedureDocs")
                .Find(d => d.ownerId == "me").Project(d => new { d.docName, d.status }).ToString();
            Assert.Contains("docName", text);
            Assert.DoesNotContain("content", text);
        }
    }
}
