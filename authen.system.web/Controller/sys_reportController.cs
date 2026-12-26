using authen.common.BaseClass;
using authen.common.Jobs;
using authen.common.Security;
using authen.Database.Mongodb.Collection;
using authen.Database.System;
using authen.system.data.DataAccess;
using authen.system.data.Models;
using authen.system.web.Filters;
using authen.system.web.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Cryptography;

namespace authen.system.web.Controller
{
    // Analytics, Excel export (background job) and Excel import (preview, then confirm).
    [ApiController]
    [Authorize]
    public partial class sys_reportController : BaseAuthenticationController
    {
        private const int MaxImportBytes = 2 * 1024 * 1024;
        private const long ImportBodyLimit = MaxImportBytes * 4L / 3 + 64 * 1024;

        private readonly sys_report_repo _repo;
        private readonly sys_user_repo _userRepo;
        private readonly IJobQueue _jobs;

        public sys_reportController(MongoDBContext context, IJobQueue jobs)
        {
            _repo = new sys_report_repo(context);
            _userRepo = new sys_user_repo(context);
            _jobs = jobs;
        }

        [HttpGet]
        [HasPermission(Permissions.ReportView)]
        public async Task<IActionResult> get_analytics() => Ok(await _repo.GetAnalytics(DateTime.UtcNow));

        // ── Export: returns a job id at once, the worker builds the file ───────

        [HttpPost]
        [HasPermission(Permissions.UserExport)]
        [Audit("user.export")]
        public IActionResult export_users()
        {
            // The database is chosen per request host, so the job keeps this request's repository.
            var repo = _userRepo;
            var job = _jobs.Enqueue(User.Identity?.Name ?? "", (progress, _) =>
            {
                progress.Report(5);
                var users = repo.GetPaged(1, -1, null).data;
                var content = UserWorkbook.Write(users, progress);
                return Task.FromResult(new JobFile(
                    $"users-{DateTime.UtcNow:yyyyMMdd-HHmm}.xlsx", UserWorkbook.MimeType, content));
            });
            return job == null
                ? StatusCode(429, new { message = "Too many jobs are waiting. Please try again later." })
                : Accepted(ToDto(job));
        }

        [HttpGet]
        public IActionResult get_job([FromQuery] string id)
        {
            var job = _jobs.Find(id, User.Identity?.Name ?? "");
            return job == null ? NotFound(new { message = "Job not found." }) : Ok(ToDto(job));
        }

        [HttpGet]
        public IActionResult get_job_file([FromQuery] string id)
        {
            var file = _jobs.Find(id, User.Identity?.Name ?? "")?.File;
            if (file == null) return NotFound(new { message = "File not found." });
            return Ok(new
            {
                strFileName = file.FileName,
                strMimeType = file.MimeType,
                strContentBase64 = Convert.ToBase64String(file.Content)
            });
        }

        // ── Import: nothing is written until the user confirms the preview ─────

        [HttpPost]
        [HasPermission(Permissions.UserImport)]
        [RequestSizeLimit(ImportBodyLimit)]
        public async Task<IActionResult> preview_import([FromBody] UserImportFileRequest request)
        {
            var buffer = new byte[MaxImportBytes];
            if (string.IsNullOrEmpty(request.strContentBase64) ||
                !Convert.TryFromBase64String(request.strContentBase64, buffer, out var length))
                return BadRequest(new { message = "Choose an .xlsx file of at most 2 MB." });
            try
            {
                var rows = UserWorkbook.Read(buffer[..length]);
                await ValidateRows(rows);
                return Ok(rows);
            }
            catch (InvalidDataException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpPost]
        [HasPermission(Permissions.UserImport)]
        [Audit("user.import")]
        [RequestSizeLimit(ImportBodyLimit)]
        public async Task<IActionResult> commit_import([FromBody] UserImportCommitRequest request)
        {
            var rows = request.arrRows ?? new List<UserImportRow>();
            if (rows.Count is 0 or > UserImportRules.MaxRows)
                return BadRequest(new { message = "There is nothing to import." });

            await ValidateRows(rows);
            if (rows.Any(r => r.arrErrors.Count > 0))
                return BadRequest(new { message = "Some rows are no longer valid. Please check the file again." });

            // Each account gets its own random password, returned once and never stored in clear text.
            var created = rows.Select(row => (row, password: CreatePassword())).ToList();
            // Hashing is slow on purpose, so the rows are hashed in parallel.
            await _repo.InsertUsers(created.AsParallel().AsOrdered().Select(c => ToUser(c.row, c.password)).ToList());
            return Ok(created.Select(c => new { c.row.strEmail, strPassword = c.password }));
        }

        // ── Helpers ────────────────────────────────────────────────────────────

        private async Task ValidateRows(List<UserImportRow> rows)
        {
            var emails = rows.Select(r => (r.strEmail ?? "").Trim()).Where(e => e.Length > 0).ToList();
            UserImportRules.Validate(rows, await _repo.GetExistingEmails(emails));
        }

        private static User ToUser(UserImportRow row, string password)
        {
            PasswordHasher.Hash(password, out var hash, out var salt);
            return new User
            {
                Username = row.strEmail,
                email = row.strEmail,
                fullName = row.strFullName,
                phone_number = row.strPhone,
                gender = row.strGender == "male" ? 1 : 0,
                role = Roles.User,
                PasswordHash = hash,
                PasswordSalt = salt
            };
        }

        private static string CreatePassword() =>
            RandomNumberGenerator.GetString("ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789", 14);

        private static object ToDto(JobInfo job) => new
        {
            strJobId = job.Id,
            strStatus = job.Status,
            intProgress = job.Progress,
            strError = job.Error ?? ""
        };
    }
}
