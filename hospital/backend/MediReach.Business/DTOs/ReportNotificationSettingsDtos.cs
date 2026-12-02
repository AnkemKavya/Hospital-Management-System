namespace MediReach.Business.DTOs;

public class NotificationDto
{
    public string Id { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string Time { get; set; } = string.Empty;
    public string Page { get; set; } = "Dashboard";
    public string Severity { get; set; } = "info";
    public bool IsRead { get; set; }
    public DateTime CreatedAtUtc { get; set; }
}

public class CreateNotificationDto
{
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string Page { get; set; } = "Dashboard";
    public string Severity { get; set; } = "info";
    public string? TargetUserId { get; set; }
    public List<string>? TargetRoles { get; set; }
}

public class HospitalSettingsDto
{
    public HospitalBrandingDto Hospital { get; set; } = new();
    public SettingsPreferencesDto Preferences { get; set; } = new();
    public SettingsSecurityDto Security { get; set; } = new();
}

public class HospitalBrandingDto
{
    public string Name { get; set; } = "Medix HMS";
    public string Address { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string LogoText { get; set; } = "❤";
}

public class SettingsPreferencesDto
{
    public string Currency { get; set; } = "INR";
    public string CurrencySymbol { get; set; } = "₹";
    public string DateFormat { get; set; } = "MMM D, YYYY";
    public bool NotifyLowStock { get; set; } = true;
    public bool NotifyPendingLabs { get; set; } = true;
    public bool NotifyPendingPayments { get; set; } = true;
    public bool NotifyAppointments { get; set; } = true;
    public bool CompactTables { get; set; } = true;
}

public class SettingsSecurityDto
{
    public string SessionTimeout { get; set; } = "60";
    public bool TwoFactorEnabled { get; set; } = true;
    public string PasswordUpdatedAt { get; set; } = "Sep 01, 2026";
}

public class ReportsSummaryDto
{
    public int TotalPatients { get; set; }
    public int CriticalPatients { get; set; }
    public int TotalAppointments { get; set; }
    public int ConfirmedAppointments { get; set; }
    public decimal TotalBilledInr { get; set; }
    public decimal TotalCollectedInr { get; set; }
    public decimal TotalOutstandingInr { get; set; }
    public decimal PharmacyInventoryValueInr { get; set; }
    public int LowStockCount { get; set; }
    public int CompletedLabsCount { get; set; }
    public string Currency { get; set; } = "INR";
}
