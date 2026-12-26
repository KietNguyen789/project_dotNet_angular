using authen.Database.System;
using System.Text.RegularExpressions;

namespace authen.procedure.data.Models
{
    // ── Request models (names match the front-end Aecm_Procedure.ts) ───────────
    // Fields the client must not decide (owner, status, dates, signer) are
    // deliberately absent: Newtonsoft ignores them if the front-end still sends them.

    public class ProcedureDocSaveRequest
    {
        public string? strDocId { get; set; }
        public string? strDocName { get; set; }
        public string? strDocType { get; set; }
        public string? strFileExtension { get; set; }
        public string? strContentBase64 { get; set; }
    }

    // Body of update_sign_procedure / update_public_procedure.
    public class ProcedureDocActionRequest
    {
        public string? strDocId { get; set; }
        // Sign only: PNG of the drawn signature, stamped onto a PDF document. Empty = not drawn.
        public string? strSignatureBase64 { get; set; }
    }

    // ── Response model ─────────────────────────────────────────────────────────
    public class ProcedureDocDto
    {
        public string strDocId { get; set; } = "";
        public string strOwnerId { get; set; } = "";
        public string strDocName { get; set; } = "";
        public string strDocType { get; set; } = "";
        public string strMimeType { get; set; } = "";
        public string strFileExtension { get; set; } = "";
        public string strContentBase64 { get; set; } = "";
        public string strStatus { get; set; } = "";
        // Always false: what the server returns is what is stored.
        public bool bolDirty { get; set; }
        public string strCreatedAt { get; set; } = "";
        public string strUpdatedAt { get; set; } = "";
        public string strSignedBy { get; set; } = "";
        public string strSignedAt { get; set; } = "";
        public string strPublishedAt { get; set; } = "";
    }

    public enum ProcedureOpResult
    {
        Ok,
        NotFound,
        Conflict
    }

    public static class ProcedureStatus
    {
        public const string Saved = "saved";
        public const string Signed = "signed";
        public const string Published = "published";

        public static readonly string[] All = { Saved, Signed, Published };
    }

    // ── Business rules (same limits as the front-end, but enforced server side) ─
    public static class ProcedureRules
    {
        public const int MaxNameLength = 200;
        public const int MaxFileSizeMb = 10;
        public const int MaxFileSizeBytes = MaxFileSizeMb * 1024 * 1024;
        // Longest base64 text a MaxFileSizeBytes file can produce.
        public const int MaxBase64Length = (MaxFileSizeBytes + 2) / 3 * 4;

        private static readonly Regex IdPattern = new("^[A-Za-z0-9-]{8,64}$", RegexOptions.Compiled);

        private sealed record DocTypeRule(Dictionary<string, string> MimeTypes, bool RequiresFile);

        // The first extension of a type is its default.
        private static readonly Dictionary<string, DocTypeRule> DocTypes = new()
        {
            ["pdf"] = new DocTypeRule(new() { ["pdf"] = "application/pdf" }, true),
            ["word"] = new DocTypeRule(new()
            {
                ["docx"] = "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                ["doc"] = "application/msword"
            }, false),
            ["excel"] = new DocTypeRule(new()
            {
                ["xlsx"] = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                ["xls"] = "application/vnd.ms-excel"
            }, false),
            ["image"] = new DocTypeRule(new()
            {
                ["png"] = "image/png",
                ["jpg"] = "image/jpeg",
                ["jpeg"] = "image/jpeg",
                ["gif"] = "image/gif",
                ["webp"] = "image/webp",
                ["bmp"] = "image/bmp"
            }, false),
        };

        public static bool IsValidDocId(string? id) => id != null && IdPattern.IsMatch(id);

        // Parses the list filter "saved,signed". Empty/null = no filter (all statuses).
        // Names are case-insensitive, duplicates are dropped, an unknown name is an error.
        public static bool TryParseStatuses(string? raw, out List<string> statuses, out string error)
        {
            statuses = new List<string>();
            error = "";
            if (string.IsNullOrWhiteSpace(raw)) return true;

            foreach (var part in raw.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries))
            {
                var status = part.ToLowerInvariant();
                if (!ProcedureStatus.All.Contains(status))
                {
                    error = $"Status must be one of: {string.Join(", ", ProcedureStatus.All)}.";
                    return false;
                }
                if (!statuses.Contains(status)) statuses.Add(status);
            }
            return true;
        }

        // Validates a save request and builds the entity to store. Returns null and
        // sets `error` when the request is invalid. Owner, status and dates are set
        // by the server, never taken from the request.
        public static ProcedureDoc? BuildForSave(ProcedureDocSaveRequest? request, string ownerId, out string error)
        {
            error = "";
            if (request == null) { error = "Request body is required."; return null; }

            if (!IsValidDocId(request.strDocId))
            { error = "Document id is invalid."; return null; }

            var name = (request.strDocName ?? "").Trim();
            if (name.Length == 0) { error = "Document name is required."; return null; }
            if (name.Length > MaxNameLength)
            { error = $"Document name must be at most {MaxNameLength} characters."; return null; }

            var docType = (request.strDocType ?? "").Trim().ToLowerInvariant();
            if (!DocTypes.TryGetValue(docType, out var rule))
            { error = "Document type must be pdf, word, excel or image."; return null; }

            var extension = (request.strFileExtension ?? "").Trim().TrimStart('.').ToLowerInvariant();
            if (!rule.MimeTypes.TryGetValue(extension, out var mimeType))
            {
                error = $"A {docType} document must have one of these extensions: {string.Join(", ", rule.MimeTypes.Keys)}.";
                return null;
            }

            var base64 = request.strContentBase64 ?? "";
            if (base64.Length > MaxBase64Length)
            { error = $"The file must be at most {MaxFileSizeMb} MB."; return null; }
            if (!TryDecodeBase64(base64, out var content))
            { error = "File content is not valid base64."; return null; }
            if (content.Length > MaxFileSizeBytes)
            { error = $"The file must be at most {MaxFileSizeMb} MB."; return null; }
            if (rule.RequiresFile && content.Length == 0)
            { error = "A PDF document must be created from a file."; return null; }

            var now = DateTime.UtcNow;
            return new ProcedureDoc
            {
                id = request.strDocId!,
                ownerId = ownerId,
                docName = name,
                docType = docType,
                mimeType = mimeType,
                fileExtension = extension,
                content = content,
                status = ProcedureStatus.Saved,
                createdAt = now,
                updatedAt = now
            };
        }

        private static bool TryDecodeBase64(string base64, out byte[] bytes)
        {
            bytes = Array.Empty<byte>();
            if (base64.Length == 0) return true;
            var buffer = new byte[base64.Length / 4 * 3 + 3];
            if (!Convert.TryFromBase64String(base64, buffer, out var written)) return false;
            bytes = buffer.AsSpan(0, written).ToArray();
            return true;
        }
    }
}
