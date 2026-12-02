using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace MediReach.Models.Entities;

[BsonIgnoreExtraElements]
public class Prescription
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string Id { get; set; } = string.Empty;

    public string PrescriptionCode { get; set; } = string.Empty;

    [BsonRepresentation(BsonType.ObjectId)]
    public string PatientId { get; set; } = string.Empty;

    [BsonRepresentation(BsonType.ObjectId)]
    public string DoctorId { get; set; } = string.Empty;

    public string MedicineName { get; set; } = string.Empty;
    public string Dosage { get; set; } = string.Empty;
    public string Duration { get; set; } = string.Empty;
    public string PrescribedDate { get; set; } = string.Empty;
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
}

[BsonIgnoreExtraElements]
public class Notification
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string Id { get; set; } = string.Empty;

    public string TargetUserId { get; set; } = string.Empty;
    public List<string> TargetRoles { get; set; } = new();
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string Page { get; set; } = "Dashboard";
    public string Severity { get; set; } = "info"; // info | warning | danger
    public bool IsRead { get; set; }
    public List<string> ReadByUserIds { get; set; } = new();
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
}

[BsonIgnoreExtraElements]
public class DoctorSchedule
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string Id { get; set; } = string.Empty;

    [BsonRepresentation(BsonType.ObjectId)]
    public string DoctorId { get; set; } = string.Empty;

    public string WorkingDaysLabel { get; set; } = "Mon-Fri";
    public List<string> WorkingDays { get; set; } = new();
    public string WorkingHours { get; set; } = "09:00 AM - 05:00 PM";
    public int SlotDurationMinutes { get; set; } = 30;
    public List<string> TimeSlots { get; set; } = new();
}

[BsonIgnoreExtraElements]
public class DoctorLeave
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string Id { get; set; } = string.Empty;

    [BsonRepresentation(BsonType.ObjectId)]
    public string DoctorId { get; set; } = string.Empty;

    public string StartDate { get; set; } = string.Empty; // YYYY-MM-DD
    public string EndDate { get; set; } = string.Empty;   // YYYY-MM-DD
    public string Reason { get; set; } = string.Empty;
    public string Status { get; set; } = "Active"; // Active | Cancelled
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
}

[BsonIgnoreExtraElements]
public class HospitalSettings
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string Id { get; set; } = string.Empty;

    public string HospitalName { get; set; } = "Medix HMS";
    public string Address { get; set; } = "42 Greenview Medical Avenue, Bengaluru 560001";
    public string Phone { get; set; } = "+91 80 4120 8890";
    public string Email { get; set; } = "care@medixhospital.in";
    public string LogoText { get; set; } = "❤";
    public string Currency { get; set; } = "INR";
    public string CurrencySymbol { get; set; } = "₹";
    public string DateFormat { get; set; } = "MMM D, YYYY";
    public bool NotifyLowStock { get; set; } = true;
    public bool NotifyPendingLabs { get; set; } = true;
    public bool NotifyPendingPayments { get; set; } = true;
    public bool NotifyAppointments { get; set; } = true;
    public bool CompactTables { get; set; } = true;
    public int SessionTimeoutMinutes { get; set; } = 60;
    public bool TwoFactorEnabled { get; set; } = true;
    public string PasswordUpdatedAt { get; set; } = "Sep 01, 2026";
}
