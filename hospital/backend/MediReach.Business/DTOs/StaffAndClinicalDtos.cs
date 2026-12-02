namespace MediReach.Business.DTOs;

public class StaffDto
{
    public string ObjectId { get; set; } = string.Empty;
    public string Id { get; set; } = string.Empty; // STF-001
    public string Initials { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string Department { get; set; } = string.Empty;
    public string Designation { get; set; } = string.Empty;
    public string AssignedWard { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string JoiningDate { get; set; } = string.Empty;
    public string EmploymentStatus { get; set; } = "Active";
    public string LoginStatus { get; set; } = "Active";
    public string RoleKey { get; set; } = string.Empty;
    public string Photo { get; set; } = string.Empty;
}

public class StaffUpsertDto
{
    public string? Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Department { get; set; } = string.Empty;
    public string Designation { get; set; } = string.Empty;
    public string? AssignedWard { get; set; }
    public string Phone { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string? JoiningDate { get; set; }
    public string EmploymentStatus { get; set; } = "Active";
    public string LoginStatus { get; set; } = "Active";
    public string? Photo { get; set; }
    public string? InitialPassword { get; set; }
}

public class DepartmentDto
{
    public string ObjectId { get; set; } = string.Empty;
    public string Code { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
}

public class AppointmentDto
{
    public string ObjectId { get; set; } = string.Empty;
    public string Id { get; set; } = string.Empty; // APT-201
    public string PatientId { get; set; } = string.Empty;
    public string Patient { get; set; } = string.Empty;
    public string DoctorId { get; set; } = string.Empty;
    public string Doctor { get; set; } = string.Empty;
    public string? DepartmentId { get; set; }
    public string Department { get; set; } = string.Empty;
    public string Date { get; set; } = string.Empty;     // Display date e.g. Sep 12, 2026
    public string IsoDate { get; set; } = string.Empty;  // YYYY-MM-DD
    public string Time { get; set; } = string.Empty;
    public string Type { get; set; } = "Consultation";
    public string Reason { get; set; } = string.Empty;
    public string Status { get; set; } = "Confirmed";
}

public class AppointmentBookDto
{
    public string? Id { get; set; }
    public string? PatientId { get; set; }
    public string? Patient { get; set; }
    public string? DoctorId { get; set; }
    public string? Doctor { get; set; }
    public string Department { get; set; } = string.Empty;
    public string Date { get; set; } = string.Empty; // Accepts YYYY-MM-DD or MMM D, YYYY
    public string Time { get; set; } = string.Empty;
    public string Type { get; set; } = "Consultation";
    public string? Reason { get; set; }
    public string Status { get; set; } = "Confirmed";
    public bool AssignDoctorToPatient { get; set; }
}

public class AdmissionDto
{
    public string ObjectId { get; set; } = string.Empty;
    public string Id { get; set; } = string.Empty; // ADM-101
    public string PatientId { get; set; } = string.Empty;
    public string Patient { get; set; } = string.Empty;
    public string DoctorId { get; set; } = string.Empty;
    public string Doctor { get; set; } = string.Empty;
    public string Condition { get; set; } = string.Empty;
    public string Ward { get; set; } = string.Empty;
    public string AdmissionCategory { get; set; } = string.Empty;
    public string Department { get; set; } = string.Empty;
    public string Room { get; set; } = string.Empty;
    public string Bed { get; set; } = string.Empty;
    public string Admitted { get; set; } = string.Empty;
    public string Days { get; set; } = "1";
    public string Status { get; set; } = "Active";
    public string DischargeDate { get; set; } = string.Empty;
    public string DischargeNotes { get; set; } = string.Empty;
}

public class AdmissionUpsertDto
{
    public string? Id { get; set; }
    public string? PatientId { get; set; }
    public string? Patient { get; set; }
    public string? DoctorId { get; set; }
    public string? Doctor { get; set; }
    public string Condition { get; set; } = string.Empty;
    public string AdmissionCategory { get; set; } = "General Ward";
    public string Department { get; set; } = "General Medicine";
    public string Room { get; set; } = string.Empty;
    public string Bed { get; set; } = string.Empty;
    public string? Admitted { get; set; }
    public int Days { get; set; } = 1;
    public string Status { get; set; } = "Active";
    public string? DischargeDate { get; set; }
    public string? DischargeNotes { get; set; }
}

public class DischargeDto
{
    public string? DischargeDate { get; set; }
    public string? DischargeNotes { get; set; }
}
