using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace MediReach.Models.Entities;

[BsonIgnoreExtraElements]
public class Patient
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string Id { get; set; } = string.Empty;

    public string PatientCode { get; set; } = string.Empty;
    public string Initials { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string Address { get; set; } = string.Empty;
    public int Age { get; set; }
    public string Gender { get; set; } = "Female";
    public string BloodGroup { get; set; } = "O+";
    public string Condition { get; set; } = string.Empty;

    [BsonRepresentation(BsonType.ObjectId)]
    public string? AssignedDoctorId { get; set; }

    public string AssignedDoctorName { get; set; } = string.Empty;
    public string AdmittedDate { get; set; } = string.Empty;
    public string Status { get; set; } = "Active"; // Active | Critical | Discharged | Inactive
    public bool IsActive { get; set; } = true;

    public List<MedicalHistoryEntry> MedicalHistory { get; set; } = new();
    public List<VitalRecord> Vitals { get; set; } = new();
    public List<PatientDocumentRecord> Documents { get; set; } = new();
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAtUtc { get; set; } = DateTime.UtcNow;
}

public class MedicalHistoryEntry
{
    public string Id { get; set; } = string.Empty;
    public string Date { get; set; } = string.Empty;

    [BsonRepresentation(BsonType.ObjectId)]
    public string? DoctorId { get; set; }

    public string DoctorName { get; set; } = string.Empty;
    public string Diagnosis { get; set; } = string.Empty;
    public string Notes { get; set; } = string.Empty;
}

public class VitalRecord
{
    public string Id { get; set; } = string.Empty;
    public string RecordedAt { get; set; } = string.Empty;
    public string BloodPressure { get; set; } = string.Empty;
    public string HeartRate { get; set; } = string.Empty;
    public string Temperature { get; set; } = string.Empty;
    public string SpO2 { get; set; } = string.Empty;
}

public class PatientDocumentRecord
{
    public string Id { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string Category { get; set; } = "Medical Report";
    public string UploadedAt { get; set; } = string.Empty;
    public string Size { get; set; } = string.Empty;
}
