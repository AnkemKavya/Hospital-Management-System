using MediReach.Business.DTOs;
using MediReach.Business.Interfaces;
using MediReach.Business.Validators;
using MediReach.Data.Interfaces;
using MediReach.Models.Entities;

namespace MediReach.Business.Services;

public class AuthService : IAuthService
{
    private readonly IUserRepository _users;
    private readonly IDoctorRepository _doctors;
    private readonly IStaffRepository _staff;
    private readonly ISettingsRepository _settings;
    private readonly PasswordHasherService _hasher;
    private readonly JwtTokenService _jwt;

    public AuthService(
        IUserRepository users,
        IDoctorRepository doctors,
        IStaffRepository staff,
        ISettingsRepository settings,
        PasswordHasherService hasher,
        JwtTokenService jwt)
    {
        _users = users;
        _doctors = doctors;
        _staff = staff;
        _settings = settings;
        _hasher = hasher;
        _jwt = jwt;
    }

    public async Task<List<AuthUserDto>> GetLoginDirectoryAsync(CancellationToken ct = default)
    {
        var active = await _users.GetActiveUsersAsync(ct);
        return active.Select(MapUser).ToList();
    }

    public async Task<LoginResponseDto> LoginAsync(LoginRequestDto request, CancellationToken ct = default)
    {
        InputValidator.ValidateEmail(request.Email, "Email address");
        InputValidator.ValidateRequired(request.Password, "Password");

        var user = await _users.GetByEmailAsync(request.Email, ct);
        if (user == null)
            throw new UnauthorizedException("Invalid email or password.");

        if (!string.Equals(user.Status, "Active", StringComparison.OrdinalIgnoreCase))
            throw new ForbiddenException("This login account is currently deactivated. Contact an Administrator.");

        if (!_hasher.Verify(request.Password, user.PasswordHash))
            throw new UnauthorizedException("Invalid email or password.");

        var (token, expiresAtUtc) = _jwt.GenerateToken(user);
        return new LoginResponseDto
        {
            Token = token,
            ExpiresAtUtc = expiresAtUtc,
            User = MapUser(user),
            Permissions = RolePermissionsProvider.GetPermissions(user.Role)
        };
    }

    public async Task<AuthUserDto> GetCurrentUserAsync(string userId, CancellationToken ct = default)
    {
        var user = await _users.GetByIdAsync(userId, ct);
        if (user == null) throw new NotFoundException("User account not found.");
        return MapUser(user);
    }

    public async Task ResetPasswordAsync(ResetPasswordRequestDto request, AuthUserDto? actor, CancellationToken ct = default)
    {
        InputValidator.ValidateEmail(request.Email, "Registered email");
        if (string.IsNullOrWhiteSpace(request.NewPassword) || request.NewPassword.Length < 8)
            throw new ValidationException("New password must be at least 8 characters long.");

        var target = await _users.GetByEmailAsync(request.Email, ct);
        if (target == null)
            throw new NotFoundException("No account found for that email address.");

        if (actor != null && actor.Role != "Administrator" && actor.Role != "HR")
        {
            if (!string.Equals(actor.Email, target.Email, StringComparison.OrdinalIgnoreCase))
                throw new ForbiddenException("You do not have permission to reset another user's password.");

            if (!string.IsNullOrWhiteSpace(request.CurrentPassword) && !_hasher.Verify(request.CurrentPassword, target.PasswordHash))
                throw new ValidationException("Current password is incorrect.");
        }

        var nextHash = _hasher.Hash(request.NewPassword);
        await _users.UpdatePasswordHashAsync(target.Id, nextHash, ct);

        if (actor?.Role == "Administrator" && target.Role == "Administrator")
        {
            var settings = await _settings.GetOrCreateAsync(ct);
            settings.PasswordUpdatedAt = InputValidator.FormatDisplayDate(DateTime.UtcNow.ToString("yyyy-MM-dd"), settings.DateFormat);
            await _settings.SaveAsync(settings, ct);
        }
    }

    public async Task UpdateAccountStatusAsync(string linkedIdOrUserId, string status, AuthUserDto actor, CancellationToken ct = default)
    {
        if (actor.Role != "Administrator" && actor.Role != "HR" && actor.Role != "Manager")
            throw new ForbiddenException("Only Administrators, Managers, or HR can activate/deactivate login accounts.");

        var normalized = string.Equals(status, "Inactive", StringComparison.OrdinalIgnoreCase) ? "Inactive" : "Active";
        var target = await _users.GetByLinkedEntityIdAsync(linkedIdOrUserId, ct) ?? await _users.GetByIdAsync(linkedIdOrUserId, ct);
        if (target == null)
            throw new NotFoundException("User account not found.");

        if (target.Role == "Administrator" && actor.Role != "Administrator")
            throw new ForbiddenException("Only an Administrator can modify Administrator accounts.");

        await _users.UpdateStatusByLinkedIdAsync(linkedIdOrUserId, normalized, ct);

        var doc = await _doctors.GetByCodeOrIdAsync(linkedIdOrUserId, ct);
        if (doc != null)
        {
            doc.LoginStatus = normalized;
            await _doctors.ReplaceAsync(doc.Id, doc, ct);
        }

        var stf = await _staff.GetByCodeOrIdAsync(linkedIdOrUserId, ct);
        if (stf != null)
        {
            stf.LoginStatus = normalized;
            await _staff.ReplaceAsync(stf.Id, stf, ct);
        }
    }

    public RolePermissionDto GetPermissionsForRole(string role) => RolePermissionsProvider.GetPermissions(role);

    private static AuthUserDto MapUser(User u) => new()
    {
        UserId = u.Id,
        Id = u.AccountCode,
        Name = u.Name,
        Email = u.Email,
        Role = u.Role,
        Department = u.Department,
        Designation = u.Designation,
        AssignedWard = u.AssignedWard,
        LinkedType = u.LinkedType,
        LinkedEntityId = u.LinkedEntityId ?? string.Empty,
        LinkedId = u.LinkedCode,
        Status = u.Status
    };
}
