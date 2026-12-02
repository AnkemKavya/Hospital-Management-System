using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace MediReach.Models.Entities;

[BsonIgnoreExtraElements]
public class Appointment
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string Id { get; set; } = string.Empty;

    public string AppointmentCode { get; set; } = string.Empty;

    [BsonRepresentation(BsonType.ObjectId)]
    public string PatientId { get; set; } = string.Empty;

    [BsonRepresentation(BsonType.ObjectId)]
    public string DoctorId { get; set; } = string.Empty;

    [BsonRepresentation(BsonType.ObjectId)]
    public string? DepartmentId { get; set; }

    public string DepartmentName { get; set; } = string.Empty;
    public string AppointmentDate { get; set; } = string.Empty; // Canonical YYYY-MM-DD
    public string TimeSlot { get; set; } = string.Empty; // e.g. 09:30 AM
    public string Type { get; set; } = "Consultation";
    public string Reason { get; set; } = string.Empty;
    public string Status { get; set; } = "Confirmed"; // Confirmed | Scheduled | In Progress | Completed | Cancelled
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
}

[BsonIgnoreExtraElements]
public class Admission
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string Id { get; set; } = string.Empty;

    public string AdmissionCode { get; set; } = string.Empty;

    [BsonRepresentation(BsonType.ObjectId)]
    public string PatientId { get; set; } = string.Empty;

    [BsonRepresentation(BsonType.ObjectId)]
    public string DoctorId { get; set; } = string.Empty;

    public string Condition { get; set; } = string.Empty;
    public string Ward { get; set; } = "General";
    public string AdmissionCategory { get; set; } = "General Ward";
    public string Department { get; set; } = "General Medicine";
    public string Room { get; set; } = string.Empty;
    public string Bed { get; set; } = string.Empty;
    public string AdmittedDate { get; set; } = string.Empty;
    public int Days { get; set; } = 1;
    public string Status { get; set; } = "Active"; // Active | Critical | Discharged
    public string DischargeDate { get; set; } = string.Empty;
    public string DischargeNotes { get; set; } = string.Empty;
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
}
