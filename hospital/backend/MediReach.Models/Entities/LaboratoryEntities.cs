using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace MediReach.Models.Entities;

[BsonIgnoreExtraElements]
public class LaboratoryRequest
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string Id { get; set; } = string.Empty;

    public string RequestCode { get; set; } = string.Empty;

    [BsonRepresentation(BsonType.ObjectId)]
    public string PatientId { get; set; } = string.Empty;

    [BsonRepresentation(BsonType.ObjectId)]
    public string DoctorId { get; set; } = string.Empty;

    public string TestName { get; set; } = string.Empty;
    public string Category { get; set; } = "Biochemistry";
    public string RequestDate { get; set; } = string.Empty;
    public string SampleDate { get; set; } = string.Empty;
    public string Priority { get; set; } = "Routine"; // Routine | Urgent | STAT
    public string Status { get; set; } = "Pending"; // Pending | Sample Collected | Processing | Completed
    public string Notes { get; set; } = string.Empty;
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
}

[BsonIgnoreExtraElements]
public class LaboratoryReport
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string Id { get; set; } = string.Empty;

    public string ReportCode { get; set; } = string.Empty;

    [BsonRepresentation(BsonType.ObjectId)]
    public string LaboratoryRequestId { get; set; } = string.Empty;

    [BsonRepresentation(BsonType.ObjectId)]
    public string PatientId { get; set; } = string.Empty;

    public string ResultSummary { get; set; } = "-";
    public string ReportFileName { get; set; } = string.Empty;
    public string ReportFileContent { get; set; } = string.Empty;
    public string Remarks { get; set; } = string.Empty;
    public string UploadedByUserId { get; set; } = string.Empty;
    public DateTime CompletedAtUtc { get; set; } = DateTime.UtcNow;
}
