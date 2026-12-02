namespace MediReach.Business.DTOs;

public class LoginRequestDto
{
    public string Email { get; set; } = string.Empty;
    public string Password { get; set; } = string.Empty;
}

public class ResetPasswordRequestDto
{
    public string Email { get; set; } = string.Empty;
    public string? CurrentPassword { get; set; }
    public string NewPassword { get; set; } = string.Empty;
}

public class AccountStatusUpdateDto
{
    public string Status { get; set; } = "Active"; // Active | Inactive
}

public class AuthUserDto
{
    public string UserId { get; set; } = string.Empty;
    public string Id { get; set; } = string.Empty; // AccountCode e.g. ACC-ADMIN
    public string Name { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Role { get; set; } = string.Empty;
    public string Department { get; set; } = string.Empty;
    public string Designation { get; set; } = string.Empty;
    public string AssignedWard { get; set; } = string.Empty;
    public string LinkedType { get; set; } = string.Empty;
    public string LinkedEntityId { get; set; } = string.Empty;
    public string LinkedId { get; set; } = string.Empty; // DOC-001 / STF-001
    public string Status { get; set; } = "Active";
}

public class LoginResponseDto
{
    public string Token { get; set; } = string.Empty;
    public DateTime ExpiresAtUtc { get; set; }
    public AuthUserDto User { get; set; } = new();
    public RolePermissionDto Permissions { get; set; } = new();
}

public class RolePermissionDto
{
    public List<string> Pages { get; set; } = new();
    public bool CanViewMedicalNotes { get; set; }
    public bool CanEditMedicalNotes { get; set; }
    public bool CanPrescribe { get; set; }
    public bool CanRequestLab { get; set; }
    public bool CanUpdateLabStatus { get; set; }
    public bool CanManageDoctors { get; set; }
    public bool CanScheduleAppointments { get; set; }
    public bool CanManagePatients { get; set; }
    public bool CanDeletePatients { get; set; }
    public bool CanManageAdmissions { get; set; }
    public bool CanAccessBilling { get; set; }
    public bool CanCreateInvoices { get; set; }
    public bool CanEditInvoices { get; set; }
    public bool CanManagePharmacy { get; set; }
    public bool CanDeletePharmacy { get; set; }
    public bool CanManageStaff { get; set; }
    public bool CanDeleteStaff { get; set; }
    public bool CanExportReports { get; set; }
    public bool CanEditHospitalSettings { get; set; }
    public bool CanEditSecurity { get; set; }
}
