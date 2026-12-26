using authen.Database.System;
using System.Text.RegularExpressions;

namespace authen.procedure.data.Models
{
    public class ChatRequest
    {
        public string? strUserInput { get; set; }
        public string? strAgentId { get; set; }
        // en | vi | ja: language of the answer.
        public string? strLanguage { get; set; }
        public List<ChatTurn>? arrHistory { get; set; }
    }

    public class ChatTurn
    {
        // user | assistant. Any other role is dropped, so a client cannot send system instructions.
        public string? strRole { get; set; }
        public string? strContent { get; set; }
    }

    // A document without its file: enough to answer questions, and cheap to load.
    public class DocumentSummary
    {
        public string name { get; set; } = "";
        public string type { get; set; } = "";
        public string status { get; set; } = "";
        public DateTime createdAt { get; set; }
        public DateTime updatedAt { get; set; }
    }

}