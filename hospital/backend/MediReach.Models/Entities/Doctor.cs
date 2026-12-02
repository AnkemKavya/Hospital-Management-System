using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace MediReach.Models.Entities;

[BsonIgnoreExtraElements]
public class Doctor
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string Id { get; set; } = string.Empty;

    public string DoctorCode { get; set; } = string.Empty;
    public string Initials { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string Specialty { get; set; } = string.Empty;

    [BsonRepresentation(BsonType.ObjectId)]
    public string? DepartmentId { get; set; }

    public string DepartmentName { get; set; } = string.Empty;
    public string Status { get; set; } = "Available"; // Available | Booked | On Leave | Unavailable
    public string WorkingDays { get; set; } = "Mon-Fri";
    public string WorkingHours { get; set; } = "09:00 AM - 05:00 PM";
    public string LeaveStatus { get; set; } = "Active"; // Active | On Leave
    public string LeaveNote { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Room { get; set; } = string.Empty;
    public string Experience { get; set; } = string.Empty;
    public string LoginStatus { get; set; } = "Active";
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
}
