namespace authen.procedure.data.Models
{
    // ── Request ────────────────────────────────────────────────────────────────

    public class DocumentQuestionRequest
    {
        public string? strQuestion { get; set; }
        // Empty = search in all recent documents of the caller.
        public string? strDocId { get; set; }
        // en | vi | ja: language of the answer.
        public string? strLanguage { get; set; }
    }

    // ── Response ───────────────────────────────────────────────────────────────

    public class DocumentAnswerDto
    {
        public string strAnswer { get; set; } = "";
        // "model" = language model, "rules" = the model is offline, the passages are quoted.
        public string strSource { get; set; } = "";
        public List<DocumentSourceDto> arrSources { get; set; } = new();
        public List<DocumentWarningDto> arrWarnings { get; set; } = new();
    }

    // Result of a search without the language model, best passage first. Empty = nothing matches.
    public class DocumentSearchDto
    {
        public List<DocumentSourceDto> arrSources { get; set; } = new();
        public List<DocumentWarningDto> arrWarnings { get; set; } = new();
    }

    // A passage of a document. intNumber is the [1] in the answer, or the rank in a search.
    public class DocumentSourceDto
    {
        public int intNumber { get; set; }
        public string strDocId { get; set; } = "";
        public string strDocName { get; set; } = "";
        public string strLocation { get; set; } = "";
        // From the largest heading to the smallest: "Chương I > Điều 3. Giá thuê".
        public string strHeading { get; set; } = "";
        public string strText { get; set; } = "";
    }

    // A document that was not read, or only in part.
    public class DocumentWarningDto
    {
        public string strDocName { get; set; } = "";
        public string strReason { get; set; } = "";
    }

    public class DocumentListItemDto
    {
        public string strDocId { get; set; } = "";
        public string strDocName { get; set; } = "";
        public string strFileExtension { get; set; } = "";
        public string strStatus { get; set; } = "";
        public bool bolReadable { get; set; }
    }

    // ── Internal ───────────────────────────────────────────────────────────────

    // A document without its file.
    public class DocumentHeader
    {
        public string id { get; set; } = "";
        public string name { get; set; } = "";
        public string extension { get; set; } = "";
        public string status { get; set; } = "";
        public DateTime updatedAt { get; set; }
    }

    // Score 0 = no word of the question is in the passage.
    public sealed record DocumentPassage(
        string DocId, string DocName, string Location, string Text, double Score = 0, string Heading = "", DateTime? updatedAt = null);
}
