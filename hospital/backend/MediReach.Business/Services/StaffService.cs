using MediReach.Business.DTOs;
using MediReach.Business.Interfaces;
using MediReach.Business.Validators;
using MediReach.Data.Interfaces;
using MediReach.Models.Entities;

namespace MediReach.Business.Services;

public class StaffService : IStaffService
{
    private readonly IStaffRepository _staff;
    private readonly IUserRepository _users;
    private readonly INotificationRepository _notifications;
    private readonly PasswordHasherService _hasher;

    public StaffService(
        IStaffRepository staff,
        IUserRepository users,
        INotificationRepository notifications,
        PasswordHasherService hasher)
    {
        _staff = staff;
        _users = users;
        _notifications = notifications;
        _hasher = hasher;
    }

    public async Task<List<StaffDto>> GetAllAsync(AuthUserDto actor, string? query, string? department, string? designation, string? status, CancellationToken ct = default)
    {
        if (!RolePermissionsProvider.GetPermissions(actor.Role).CanManageStaff)
            throw new ForbiddenException("Only Administrators, Managers, or HR can access staff management.");

        var list = await _staff.SearchAsync(query, department, designation, status, ct);
        return list.Select(MapStaff).ToList();
    }

    public async Task<StaffDto> GetByIdAsync(string idOrCode, AuthUserDto actor, CancellationToken ct = default)
    {
        if (!RolePermissionsProvider.GetPermissions(actor.Role).CanManageStaff)
            throw new ForbiddenException("Access restricted to Staff Administrators / HR.");

        var stf = await _staff.GetByCodeOrIdAsync(idOrCode, ct) ?? throw new NotFoundException("Staff member not found.");
        return MapStaff(stf);
    }

    public async Task<StaffDto> CreateAsync(StaffUpsertDto dto, AuthUserDto actor, CancellationToken ct = default)
    {
        if (!RolePermissionsProvider.GetPermissions(actor.Role).CanManageStaff)
            throw new ForbiddenException("Only Administrators, Managers, or HR can add staff.");

        InputValidator.ValidateRequired(dto.Name, "Staff Name");
        InputValidator.ValidateRequired(dto.Department, "Department");
        InputValidator.ValidateRequired(dto.Designation, "Designation");
        InputValidator.ValidateRequired(dto.Phone, "Contact Number");
        InputValidator.ValidateEmail(dto.Email, "Email");
        InputValidator.ValidateNonDoctorStaff(dto.Name, dto.Designation);

        if (await _users.GetByEmailAsync(dto.Email, ct) != null)
            throw new ConflictException($"Email {dto.Email} is already registered.");

        var all = await _staff.GetAllAsync(ct);
        var code = !string.IsNullOrWhiteSpace(dto.Id) ? dto.Id.Trim() : InputValidator.NextCode(all, s => s.StaffCode, "STF-", 1, 3);
        var derivedRole = InputValidator.ResolveStaffRole(dto.Designation, dto.Department);

        var stf = new Staff
        {
            StaffCode = code,
            Initials = InputValidator.GetInitials(dto.Name),
            Name = dto.Name.Trim(),
            Department = dto.Department.Trim(),
            Designation = dto.Designation.Trim(),
            AssignedWard = dto.Department.Trim() == "Nursing" ? (dto.AssignedWard ?? "General Ward").Trim() : string.Empty,
            Phone = dto.Phone.Trim(),
            Email = dto.Email.Trim(),
            JoiningDate = InputValidator.FormatDisplayDate(dto.JoiningDate ?? "2026-09-12"),
            EmploymentStatus = string.IsNullOrWhiteSpace(dto.EmploymentStatus) ? "Active" : dto.EmploymentStatus.Trim(),
            LoginStatus = string.IsNullOrWhiteSpace(dto.LoginStatus) ? "Active" : dto.LoginStatus.Trim(),
            RoleKey = derivedRole,
            PhotoUrl = dto.Photo ?? string.Empty,
            IsActive = true
        };
        await _staff.CreateAsync(stf, ct);

        var plain = string.IsNullOrWhiteSpace(dto.InitialPassword) ? "Medix@2026" : dto.InitialPassword;
        if (plain.Length < 8)
            throw new ValidationException("Initial Login Password must be at least 8 characters.");

        await _users.CreateAsync(new User
        {
            AccountCode = $"ACC-{code}",
            Name = stf.Name,
            Email = stf.Email,
            PasswordHash = _hasher.Hash(plain),
            Role = derivedRole,
            Department = stf.Department,
            Designation = stf.Designation,
            AssignedWard = stf.AssignedWard,
            LinkedType = "staff",
            LinkedEntityId = stf.Id,
            LinkedCode = stf.StaffCode,
            Status = stf.LoginStatus
        }, ct);

        await _notifications.CreateAsync(new Notification
        {
            Title = "Staff Member Added",
            Description = $"{stf.Name} ({stf.Designation} · {stf.Department}) onboarded",
            Page = "Staff",
            Severity = "info",
            TargetRoles = new() { "Administrator", "Manager", "HR" }
        }, ct);

        return MapStaff(stf);
    }

    public async Task<StaffDto> UpdateAsync(string idOrCode, StaffUpsertDto dto, AuthUserDto actor, CancellationToken ct = default)
    {
        if (!RolePermissionsProvider.GetPermissions(actor.Role).CanManageStaff)
            throw new ForbiddenException("Only Administrators, Managers, or HR can update staff.");

        var stf = await _staff.GetByCodeOrIdAsync(idOrCode, ct) ?? throw new NotFoundException("Staff member not found.");

        if (!string.IsNullOrWhiteSpace(dto.Name) || !string.IsNullOrWhiteSpace(dto.Designation))
        {
            InputValidator.ValidateNonDoctorStaff(
                string.IsNullOrWhiteSpace(dto.Name) ? stf.Name : dto.Name,
                string.IsNullOrWhiteSpace(dto.Designation) ? stf.Designation : dto.Designation
            );
        }

        if (!string.IsNullOrWhiteSpace(dto.Name))
        {
            stf.Name = dto.Name.Trim();
            stf.Initials = InputValidator.GetInitials(stf.Name);
        }
        if (!string.IsNullOrWhiteSpace(dto.Department)) stf.Department = dto.Department.Trim();
        if (!string.IsNullOrWhiteSpace(dto.Designation)) stf.Designation = dto.Designation.Trim();
        stf.AssignedWard = stf.Department == "Nursing" ? (dto.AssignedWard ?? stf.AssignedWard) : string.Empty;
        if (!string.IsNullOrWhiteSpace(dto.Phone)) stf.Phone = dto.Phone.Trim();
        if (!string.IsNullOrWhiteSpace(dto.Email)) stf.Email = dto.Email.Trim();
        if (!string.IsNullOrWhiteSpace(dto.JoiningDate)) stf.JoiningDate = InputValidator.FormatDisplayDate(dto.JoiningDate);
        if (!string.IsNullOrWhiteSpace(dto.EmploymentStatus)) stf.EmploymentStatus = dto.EmploymentStatus.Trim();
        if (!string.IsNullOrWhiteSpace(dto.LoginStatus)) stf.LoginStatus = dto.LoginStatus.Trim();
        if (dto.Photo != null) stf.PhotoUrl = dto.Photo;
        stf.RoleKey = InputValidator.ResolveStaffRole(stf.Designation, stf.Department);

        await _staff.ReplaceAsync(stf.Id, stf, ct);

        var user = await _users.GetByLinkedEntityIdAsync(stf.Id, ct);
        if (user != null)
        {
            user.Name = stf.Name;
            user.Email = stf.Email;
            user.Department = stf.Department;
            user.Designation = stf.Designation;
            user.AssignedWard = stf.AssignedWard;
            user.Role = stf.RoleKey;
            user.Status = stf.LoginStatus;
            user.UpdatedAtUtc = DateTime.UtcNow;
            await _users.ReplaceAsync(user.Id, user, ct);
        }

        return MapStaff(stf);
    }

    public async Task DeleteOrDeactivateAsync(string idOrCode, AuthUserDto actor, CancellationToken ct = default)
    {
        if (!RolePermissionsProvider.GetPermissions(actor.Role).CanDeleteStaff)
            throw new ForbiddenException("Only Administrators or HR can delete staff records.");

        var stf = await _staff.GetByCodeOrIdAsync(idOrCode, ct) ?? throw new NotFoundException("Staff member not found.");
        stf.IsActive = false;
        stf.EmploymentStatus = "Inactive";
        stf.LoginStatus = "Inactive";
        await _staff.ReplaceAsync(stf.Id, stf, ct);
        await _users.UpdateStatusByLinkedIdAsync(stf.Id, "Inactive", ct);
    }

    private static StaffDto MapStaff(Staff s) => new()
    {
        ObjectId = s.Id,
        Id = s.StaffCode,
        Initials = s.Initials,
        Name = s.Name,
        Department = s.Department,
        Designation = s.Designation,
        AssignedWard = s.AssignedWard,
        Phone = s.Phone,
        Email = s.Email,
        JoiningDate = s.JoiningDate,
        EmploymentStatus = s.EmploymentStatus,
        LoginStatus = s.LoginStatus,
        RoleKey = s.RoleKey,
        Photo = s.PhotoUrl
    };
}
