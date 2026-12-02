using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using MediReach.Business.DTOs;
using MediReach.Models.Entities;
using Microsoft.IdentityModel.Tokens;

namespace MediReach.Business.Services;

public class PasswordHasherService
{
    private const int SaltSize = 16;
    private const int KeySize = 32;
    private const int Iterations = 100_000;

    public string Hash(string plainText)
    {
        var salt = RandomNumberGenerator.GetBytes(SaltSize);
        var key = Rfc2898DeriveBytes.Pbkdf2(plainText, salt, Iterations, HashAlgorithmName.SHA256, KeySize);
        return $"PBKDF2${Iterations}${Convert.ToBase64String(salt)}${Convert.ToBase64String(key)}";
    }

    public bool Verify(string plainText, string storedHash)
    {
        var parts = storedHash.Split('$');
        if (parts.Length != 4 || parts[0] != "PBKDF2" || !int.TryParse(parts[1], out var iterations))
            return false;

        var salt = Convert.FromBase64String(parts[2]);
        var expectedKey = Convert.FromBase64String(parts[3]);
        var actualKey = Rfc2898DeriveBytes.Pbkdf2(plainText, salt, iterations, HashAlgorithmName.SHA256, expectedKey.Length);
        return CryptographicOperations.FixedTimeEquals(actualKey, expectedKey);
    }
}

public class JwtOptions
{
    public string Secret { get; set; } = string.Empty;
    public string Issuer { get; set; } = "MediReach.API";
    public string Audience { get; set; } = "MediReach.Client";
    public int ExpiryMinutes { get; set; } = 720;
}

public class JwtTokenService
{
    private readonly JwtOptions _options;

    public JwtTokenService(JwtOptions options)
    {
        _options = options;
    }

    public (string Token, DateTime ExpiresAtUtc) GenerateToken(User user)
    {
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_options.Secret));
        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);
        var expires = DateTime.UtcNow.AddMinutes(_options.ExpiryMinutes > 0 ? _options.ExpiryMinutes : 720);

        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub, user.Id),
            new(ClaimTypes.NameIdentifier, user.Id),
            new(ClaimTypes.Email, user.Email),
            new(ClaimTypes.Name, user.Name),
            new(ClaimTypes.Role, user.Role),
            new("account_code", user.AccountCode),
            new("department", user.Department ?? string.Empty),
            new("designation", user.Designation ?? string.Empty),
            new("assigned_ward", user.AssignedWard ?? string.Empty),
            new("linked_type", user.LinkedType ?? string.Empty),
            new("linked_entity_id", user.LinkedEntityId ?? string.Empty),
            new("linked_code", user.LinkedCode ?? string.Empty),
        };

        var token = new JwtSecurityToken(
            issuer: _options.Issuer,
            audience: _options.Audience,
            claims: claims,
            expires: expires,
            signingCredentials: creds
        );

        return (new JwtSecurityTokenHandler().WriteToken(token), expires);
    }
}

public static class RolePermissionsProvider
{
    public static RolePermissionDto GetPermissions(string role) => role switch
    {
        "Administrator" => new RolePermissionDto
        {
            Pages = new() { "Dashboard", "Patients", "Doctors", "Appointments", "Admissions", "Billing", "Pharmacy", "Laboratory", "Staff", "Reports", "Settings" },
            CanViewMedicalNotes = true, CanEditMedicalNotes = true, CanPrescribe = true,
            CanRequestLab = true, CanUpdateLabStatus = true, CanManageDoctors = true,
            CanScheduleAppointments = true, CanManagePatients = true, CanDeletePatients = true,
            CanManageAdmissions = true, CanAccessBilling = true, CanCreateInvoices = true,
            CanEditInvoices = true, CanManagePharmacy = true, CanDeletePharmacy = true,
            CanManageStaff = true, CanDeleteStaff = true, CanExportReports = true,
            CanEditHospitalSettings = true, CanEditSecurity = true
        },
        "Manager" => new RolePermissionDto
        {
            Pages = new() { "Dashboard", "Patients", "Doctors", "Appointments", "Admissions", "Billing", "Pharmacy", "Laboratory", "Staff", "Reports", "Settings" },
            CanViewMedicalNotes = true, CanEditMedicalNotes = false, CanPrescribe = false,
            CanRequestLab = true, CanUpdateLabStatus = true, CanManageDoctors = true,
            CanScheduleAppointments = true, CanManagePatients = true, CanDeletePatients = false,
            CanManageAdmissions = true, CanAccessBilling = true, CanCreateInvoices = true,
            CanEditInvoices = true, CanManagePharmacy = true, CanDeletePharmacy = false,
            CanManageStaff = true, CanDeleteStaff = false, CanExportReports = true,
            CanEditHospitalSettings = true, CanEditSecurity = false
        },
        "Doctor" => new RolePermissionDto
        {
            Pages = new() { "Dashboard", "Patients", "Appointments", "Laboratory" },
            CanViewMedicalNotes = true, CanEditMedicalNotes = true, CanPrescribe = true,
            CanRequestLab = true, CanScheduleAppointments = true
        },
        "Receptionist" => new RolePermissionDto
        {
            Pages = new() { "Dashboard", "Patients", "Doctors", "Appointments", "Admissions" },
            CanScheduleAppointments = true, CanManagePatients = true, CanManageAdmissions = true
        },
        "Laboratory" => new RolePermissionDto
        {
            Pages = new() { "Dashboard", "Laboratory" },
            CanUpdateLabStatus = true
        },
        "Nursing" => new RolePermissionDto
        {
            Pages = new() { "Dashboard", "Admissions", "Patients" },
            CanViewMedicalNotes = true, CanManageAdmissions = true
        },
        "Billing" => new RolePermissionDto
        {
            Pages = new() { "Dashboard", "Billing", "Reports" },
            CanAccessBilling = true, CanCreateInvoices = true, CanEditInvoices = true, CanExportReports = true
        },
        "HR" => new RolePermissionDto
        {
            Pages = new() { "Dashboard", "Staff", "Doctors" },
            CanManageStaff = true, CanDeleteStaff = true
        },
        "Pharmacy" => new RolePermissionDto
        {
            Pages = new() { "Dashboard", "Pharmacy", "Reports" },
            CanManagePharmacy = true, CanExportReports = true
        },
        _ => new RolePermissionDto // Housekeeping, Security, Other
        {
            Pages = new() { "Dashboard" }
        }
    };
}
