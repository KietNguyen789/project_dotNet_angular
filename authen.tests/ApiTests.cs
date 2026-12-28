using authen.common.Security;
using authen.Database.Mongodb.Collection;
using authen.Database.System;
using authen.extensions;
using authen.procedure.data.Models;
using authen.procedure.web.Services;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.IdentityModel.Tokens;
using MongoDB.Driver;
using NSubstitute;
using System.IdentityModel.Tokens.Jwt;
using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Security.Claims;
using System.Text;
using Xunit;

namespace authen.tests
{
    // Runs the real pipeline (routing, JWT, permissions, rate limits). MongoDB is a fake and the
    // connection string points nowhere, so no database is ever read or written.
    public class ApiTests : IClassFixture<ApiTests.App>
    {
        private const string Key = "test-key-that-is-long-enough-for-hmac-sha256";

        public sealed class App : WebApplicationFactory<GlobalExceptionHandler>
        {
            protected override void ConfigureWebHost(IWebHostBuilder builder)
            {
                builder.UseSetting("AppSettings:SecretKey", Key);
                builder.UseSetting("AppSettings:Issuer", "test-issuer");
                builder.UseSetting("AppSettings:Audience", "test-audience");
                builder.UseSetting("ConnectionStrings:MongoDB", "mongodb://127.0.0.1:1/?serverSelectionTimeoutMS=200");
                builder.UseSetting("RedisConfiguration:Enable", "false");
                builder.ConfigureTestServices(services =>
                {
                    services.AddScoped<IRolePermissionStore, DefaultStore>();
                    services.AddScoped(_ => FakeDatabase());
                    services.AddSingleton(new ChatService(
                        new RuleResponder(), new RuleResponder(), NullLogger<ChatService>.Instance));
                });
            }

            private sealed class DefaultStore : IRolePermissionStore
            {
                public Task<IReadOnlySet<string>> GetPermissionsAsync(string role) =>
                    Task.FromResult(Roles.DefaultPermissions(role));
            }

            private static MongoDBContext FakeDatabase()
            {
                var cursor = Substitute.For<IAsyncCursor<DocumentSummary>>();
                cursor.Current.Returns(new[] { new DocumentSummary { name = "Contract", type = "pdf", status = "saved" } });
                cursor.MoveNextAsync(default).ReturnsForAnyArgs(true, false);
                var documents = Substitute.For<IMongoCollection<ProcedureDoc>>();
                documents.FindAsync(Arg.Any<FilterDefinition<ProcedureDoc>>(),
                        Arg.Any<FindOptions<ProcedureDoc, DocumentSummary>>(), Arg.Any<CancellationToken>())
                    .Returns(cursor);
                var database = Substitute.For<IMongoDatabase>();
                database.GetCollection<ProcedureDoc>("ProcedureDocs").Returns(documents);
                return new MongoDBContext(database);
            }
        }

        private readonly App _app;
        public ApiTests(App app) => _app = app;

        private HttpClient Client(string? role = null, string issuer = "test-issuer")
        {
            var client = _app.CreateClient();
            if (role == null) return client;
            var token = new JwtSecurityToken(issuer, "test-audience",
                new[] { new Claim(ClaimTypes.Name, Guid.NewGuid().ToString()), new Claim(ClaimTypes.Role, role) },
                expires: DateTime.UtcNow.AddMinutes(5),
                signingCredentials: new SigningCredentials(
                    new SymmetricSecurityKey(Encoding.UTF8.GetBytes(Key)), SecurityAlgorithms.HmacSha256));
            client.DefaultRequestHeaders.Authorization =
                new AuthenticationHeaderValue("Bearer", new JwtSecurityTokenHandler().WriteToken(token));
            return client;
        }

        [Theory]
        [InlineData("GET", "/sys_audit.ctr/get_list")]
        [InlineData("GET", "/sys_permission.ctr/get_matrix")]
        [InlineData("POST", "/sys_report.ctr/export_users")]
        [InlineData("POST", "/sys_permission.ctr/create_role")]
        [InlineData("GET", "/shop_product.ctr/get_managed_list")]
        [InlineData("GET", "/shop_order.ctr/get_my_orders")]
        [InlineData("POST", "/mcp")]
        public async Task Protected_actions_need_a_login_and_the_permission(string method, string url)
        {
            HttpRequestMessage Request() => new(new HttpMethod(method), url);
            Assert.Equal(HttpStatusCode.Unauthorized, (await Client().SendAsync(Request())).StatusCode);
            var asUser = (await Client("User").SendAsync(Request())).StatusCode;
            // A normal user may use the assistant tools, but none of the administration actions.
            if (url == "/mcp") Assert.NotEqual(HttpStatusCode.Forbidden, asUser);
            else Assert.Equal(HttpStatusCode.Forbidden, asUser);
        }

        // 503 = allowed, but this test host has no PostgreSQL.
        [Theory]
        [InlineData("Customer", "/shop_product.ctr/get_list", HttpStatusCode.ServiceUnavailable)]
        [InlineData("Customer", "/shop_order.ctr/get_my_orders", HttpStatusCode.ServiceUnavailable)]
        [InlineData("Customer", "/shop_product.ctr/get_managed_list", HttpStatusCode.Forbidden)]
        [InlineData("Customer", "/sys_user.ctr/getListUse", HttpStatusCode.Forbidden)]
        [InlineData("Shopkeeper", "/shop_product.ctr/get_managed_list", HttpStatusCode.ServiceUnavailable)]
        [InlineData("Shopkeeper", "/shop_order.ctr/get_my_orders", HttpStatusCode.Forbidden)]
        [InlineData("Shopkeeper", "/sys_user.ctr/getElementById", HttpStatusCode.Forbidden)]
        [InlineData("Customer", "/p_documentqa.ctr/get_list_document", HttpStatusCode.Forbidden)]
        [InlineData("Admin", "/shop_product.ctr/get_managed_list", HttpStatusCode.ServiceUnavailable)]
        [InlineData("Admin", "/shop_order.ctr/get_my_orders", HttpStatusCode.ServiceUnavailable)]
        public async Task Each_role_reaches_only_its_own_actions(string role, string url, HttpStatusCode expected) =>
            Assert.Equal(expected, (await Client(role).GetAsync(url)).StatusCode);

        [Fact]
        public async Task Token_of_another_issuer_is_refused()
        {
            var response = await Client("Admin", issuer: "someone-else").GetAsync("/sys_audit.ctr/get_list");
            Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        }

        [Fact]
        public async Task Assistant_streams_an_answer_about_the_callers_documents()
        {
            var response = await Client("User").PostAsJsonAsync("/p_llmserver.ctr/stream_chat", new { strUserInput = "How many?" });
            var body = await response.Content.ReadAsStringAsync();
            Assert.Equal("text/event-stream", response.Content.Headers.ContentType?.MediaType);
            Assert.Contains("Contract", body);
            Assert.EndsWith("data: [DONE]\n\n", body);
        }

        [Fact]
        public async Task Assistant_limits_each_user_separately()
        {
            var busy = Client("User");
            var codes = new List<HttpStatusCode>();
            for (var i = 0; i < 16; i++)
                codes.Add((await busy.PostAsJsonAsync("/p_llmserver.ctr/get_chat_result", new { strUserInput = "" })).StatusCode);
            Assert.Equal(HttpStatusCode.BadRequest, codes[0]);
            Assert.Equal(HttpStatusCode.TooManyRequests, codes[^1]);
            var other = await Client("User").PostAsJsonAsync("/p_llmserver.ctr/get_chat_result", new { strUserInput = "hi" });
            Assert.Equal(HttpStatusCode.OK, other.StatusCode);
        }

        [Fact]
        public async Task Health_and_api_description_are_available()
        {
            Assert.Equal(HttpStatusCode.OK, (await Client().GetAsync("/health/live")).StatusCode);
            Assert.Equal(HttpStatusCode.ServiceUnavailable, (await Client().GetAsync("/health/ready")).StatusCode);
            Assert.Equal(HttpStatusCode.OK, (await Client().GetAsync("/swagger/v1/swagger.json")).StatusCode);
        }

        [Fact]
        public async Task Mcp_client_can_list_its_documents()
        {
            var client = Client("User");
            client.DefaultRequestHeaders.Accept.ParseAdd("application/json");
            client.DefaultRequestHeaders.Accept.ParseAdd("text/event-stream");
            var start = await client.PostAsJsonAsync("/mcp", new
            {
                jsonrpc = "2.0", id = 1, method = "initialize",
                @params = new { protocolVersion = "2025-06-18", capabilities = new { }, clientInfo = new { name = "t", version = "1" } }
            });
            Assert.Equal(HttpStatusCode.OK, start.StatusCode);
            if (start.Headers.TryGetValues("Mcp-Session-Id", out var session))
                client.DefaultRequestHeaders.Add("Mcp-Session-Id", session.First());

            var call = await client.PostAsJsonAsync("/mcp", new
            {
                jsonrpc = "2.0", id = 2, method = "tools/call",
                @params = new { name = "list_my_documents", arguments = new { status = "saved" } }
            });
            Assert.Contains("Contract", await call.Content.ReadAsStringAsync());
        }
    }
}
