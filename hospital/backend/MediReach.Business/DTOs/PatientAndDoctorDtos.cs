using MediReach.Models.Entities;

namespace MediReach.Business.DTOs;

public class PatientDto
{
    public string ObjectId { get; set; } = string.Empty;
    public string Id { get; set; } = string.Empty; // PatientCode e.g. P-001
    public string Initials { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string Address { get; set; } = string.Empty;
    public string Age { get; set; } = string.Empty;
    public string Gender { get; set; } = string.Empty;
    public string Blood { get; set; } = string.Empty;
    public string Condition { get; set; } = string.Empty;
    public string? AssignedDoctorId { get; set; }
    public string Doctor { get; set; } = string.Empty;
    public string Admitted { get; set; } = string.Empty;
    public string Status { get; set; } = "Active";
    public List<MedicalHistoryEntry>? MedicalHistory { get; set; }
    public List<VitalRecord>? Vitals { get; set; }
    public List<PatientDocumentRecord>? Documents { get; set; }
}

public class PatientUpsertDto
{
    public string? Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public int Age { get; set; }
    public string Gender { get; set; } = "Female";
    public string Blood { get; set; } = "O+";
    public string? Email { get; set; }
    public string? Phone { get; set; }
    public string? Address { get; set; }
    public string Condition { get; set; } = string.Empty;
    public string? AssignedDoctorId { get; set; }
    public string? Doctor { get; set; }
    public string? Admitted { get; set; }
    public string Status { get; set; } = "Active";
}

public class MedicalHistoryCreateDto
{
    public string Diagnosis { get; set; } = string.Empty;
    public string Notes { get; set; } = string.Empty;
    public string? Date { get; set; }
}

public class VitalCreateDto
{
    public string BloodPressure { get; set; } = string.Empty;
    public string HeartRate { get; set; } = string.Empty;
    public string Temperature { get; set; } = string.Empty;
    public string SpO2 { get; set; } = string.Empty;
    public string? RecordedAt { get; set; }
}

public class PatientDocumentCreateDto
{
    public string Name { get; set; } = string.Empty;
    public string Category { get; set; } = "Medical Report";
    public string Size { get; set; } = "120 KB";
    public string? UploadedAt { get; set; }
}

public class PrescriptionCreateDto
{
    public string PatientIdOrName { get; set; } = string.Empty;
    public string? DoctorIdOrName { get; set; }
    public string Medicine { get; set; } = string.Empty;
    public string Dosage { get; set; } = string.Empty;
    public string Duration { get; set; } = "7 days";
    public string? Date { get; set; }
}

public class PrescriptionDto
{
    public string ObjectId { get; set; } = string.Empty;
    public string Id { get; set; } = string.Empty;
    public string PatientId { get; set; } = string.Empty;
    public string Patient { get; set; } = string.Empty;
    public string DoctorId { get; set; } = string.Empty;
    public string Doctor { get; set; } = string.Empty;
    public string Medicine { get; set; } = string.Empty;
    public string Dosage { get; set; } = string.Empty;
    public string Duration { get; set; } = string.Empty;
    public string Date { get; set; } = string.Empty;
}

public class PatientProfileDto
{
    public PatientDto Patient { get; set; } = new();
    public List<AppointmentDto> Appointments { get; set; } = new();
    public List<AdmissionDto> Admissions { get; set; } = new();
    public List<LaboratoryRequestDto> LaboratoryReports { get; set; } = new();
    public List<PrescriptionDto> Prescriptions { get; set; } = new();
    public List<InvoiceDto> Invoices { get; set; } = new();
    public List<PaymentDto> Payments { get; set; } = new();
    public List<MedicalHistoryEntry> MedicalHistory { get; set; } = new();
    public List<VitalRecord> Vitals { get; set; } = new();
    public List<PatientDocumentRecord> Documents { get; set; } = new();
}

public class DoctorDto
{
    public string ObjectId { get; set; } = string.Empty;
    public string Id { get; set; } = string.Empty; // DOC-001
    public string Initials { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string Specialty { get; set; } = string.Empty;
    public string Department { get; set; } = string.Empty;
    public string? DepartmentId { get; set; }
    public string Status { get; set; } = "Available";
    public string Days { get; set; } = string.Empty;
    public string WorkingHours { get; set; } = string.Empty;
    public string LeaveStatus { get; set; } = "Active";
    public string LeaveNote { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Room { get; set; } = string.Empty;
    public string Experience { get; set; } = string.Empty;
    public string LoginStatus { get; set; } = "Active";
}

public class DoctorUpsertDto
{
    public string? Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Specialty { get; set; } = string.Empty;
    public string Department { get; set; } = string.Empty;
    public string Status { get; set; } = "Available";
    public string Days { get; set; } = "Mon-Fri";
    public string WorkingHours { get; set; } = "09:00 AM - 05:00 PM";
    public string LeaveStatus { get; set; } = "Active";
    public string? LeaveNote { get; set; }
    public string? Phone { get; set; }
    public string? Email { get; set; }
    public string? Room { get; set; }
    public string? Experience { get; set; }
    public string LoginStatus { get; set; } = "Active";
    public string? InitialPassword { get; set; }
}

public class DoctorWorkingHoursUpdateDto
{
    public string Days { get; set; } = "Mon-Fri";
    public string WorkingHours { get; set; } = "09:00 AM - 05:00 PM";
    public List<string>? TimeSlots { get; set; }
}

public class DoctorLeaveCreateDto
{
    public string StartDate { get; set; } = string.Empty;
    public string EndDate { get; set; } = string.Empty;
    public string Reason { get; set; } = string.Empty;
}

public class SlotDetailDto
{
    public string Time { get; set; } = string.Empty;
    public string Status { get; set; } = "Available"; // Available | Booked | On Leave | Unavailable
    public AppointmentDto? Appointment { get; set; }
}

public class DoctorAvailabilityResponseDto
{
    public DoctorDto Doctor { get; set; } = new();
    public string Date { get; set; } = string.Empty;
    public bool IsOnLeave { get; set; }
    public bool IsUnavailable { get; set; }
    public bool IsWorkingDay { get; set; }
    public List<string> BookedSlots { get; set; } = new();
    public List<string> AvailableSlots { get; set; } = new();
    public List<SlotDetailDto> SlotDetails { get; set; } = new();
}
