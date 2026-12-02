using MediReach.Business.DTOs;
using MediReach.Business.Interfaces;
using MediReach.Business.Validators;
using MediReach.Data.Interfaces;
using MediReach.Models.Constants;
using MediReach.Models.Entities;

namespace MediReach.Business.Services;

public class LaboratoryService : ILaboratoryService
{
    private readonly ILaboratoryRepository _laboratory;
    private readonly IPatientRepository _patients;
    private readonly IDoctorRepository _doctors;
    private readonly INotificationRepository _notifications;

    public LaboratoryService(
        ILaboratoryRepository laboratory,
        IPatientRepository patients,
        IDoctorRepository doctors,
        INotificationRepository notifications)
    {
        _laboratory = laboratory;
        _patients = patients;
        _doctors = doctors;
        _notifications = notifications;
    }

    public async Task<List<LaboratoryRequestDto>> GetAllRequestsAsync(AuthUserDto actor, CancellationToken ct = default)
    {
        var perms = RolePermissionsProvider.GetPermissions(actor.Role);
        if (!perms.Pages.Contains("Laboratory"))
            throw new ForbiddenException($"{actor.Role} role does not have access to Laboratory records.");

        var reqs = await _laboratory.GetAllRequestsAsync(ct);
        if (actor.Role == "Doctor")
        {
            var allPatients = await _patients.GetAllAsync(ct);
            var myPatientIds = allPatients.Where(p => p.AssignedDoctorId == actor.LinkedEntityId).Select(p => p.Id).ToHashSet();
            reqs = reqs.Where(r => r.DoctorId == actor.LinkedEntityId || myPatientIds.Contains(r.PatientId)).ToList();
        }

        return await MapRequestsAsync(reqs, ct);
    }

    public async Task<List<LaboratoryRequestDto>> GetPatientReportsAsync(string patientIdOrCode, AuthUserDto actor, CancellationToken ct = default)
    {
        var perms = RolePermissionsProvider.GetPermissions(actor.Role);
        if (!perms.Pages.Contains("Laboratory") && !perms.Pages.Contains("Patients"))
            throw new ForbiddenException("Access restricted.");

        var pat = await _patients.GetByCodeOrIdAsync(patientIdOrCode, ct)
                  ?? await _patients.GetByNameAsync(patientIdOrCode, ct)
                  ?? throw new NotFoundException("Patient not found.");
        var reqs = await _laboratory.GetRequestsByPatientIdAsync(pat.Id, ct);
        return await MapRequestsAsync(reqs, ct);
    }

    public async Task<LaboratoryRequestDto> CreateRequestAsync(LaboratoryRequestCreateDto dto, AuthUserDto actor, CancellationToken ct = default)
    {
        var perms = RolePermissionsProvider.GetPermissions(actor.Role);
        if (!perms.CanRequestLab && !perms.CanUpdateLabStatus)
            throw new ForbiddenException("You do not have permission to create lab requests.");

        InputValidator.ValidateRequired(dto.Test, "Test Name");
        var status = string.IsNullOrWhiteSpace(dto.Status) ? "Pending" : dto.Status.Trim();
        if (!HospitalConstants.LabStatuses.Contains(status))
            throw new ValidationException($"Invalid laboratory status. Allowed: {string.Join(", ", HospitalConstants.LabStatuses)}.");

        var pat = (!string.IsNullOrWhiteSpace(dto.PatientId) ? await _patients.GetByCodeOrIdAsync(dto.PatientId, ct) : null)
                  ?? (!string.IsNullOrWhiteSpace(dto.Patient) ? await _patients.GetByNameAsync(dto.Patient, ct) : null)
                  ?? throw new NotFoundException("Patient not found.");
        var doc = (!string.IsNullOrWhiteSpace(dto.DoctorId) ? await _doctors.GetByCodeOrIdAsync(dto.DoctorId, ct) : null)
                  ?? (!string.IsNullOrWhiteSpace(dto.OrderedBy) ? await _doctors.GetByNameAsync(dto.OrderedBy, ct) : null)
                  ?? (actor.Role == "Doctor" ? await _doctors.GetByCodeOrIdAsync(actor.LinkedEntityId, ct) : null)
                  ?? (await _doctors.GetAllAsync(ct)).First();

        var all = await _laboratory.GetAllRequestsAsync(ct);
        var code = !string.IsNullOrWhiteSpace(dto.Id) ? dto.Id.Trim() : InputValidator.NextCode(all, r => r.RequestCode, "LAB-", 501, 3);

        var req = new LaboratoryRequest
        {
            RequestCode = code,
            PatientId = pat.Id,
            DoctorId = doc.Id,
            TestName = dto.Test.Trim(),
            Category = string.IsNullOrWhiteSpace(dto.Category) ? "Biochemistry" : dto.Category.Trim(),
            RequestDate = InputValidator.FormatDisplayDate(dto.Date ?? "2026-09-11"),
            SampleDate = InputValidator.FormatDisplayDate(dto.SampleDate ?? dto.Date ?? "2026-09-11"),
            Priority = string.IsNullOrWhiteSpace(dto.Priority) ? "Routine" : dto.Priority.Trim(),
            Status = status,
            Notes = (dto.Notes ?? "").Trim()
        };
        await _laboratory.CreateRequestAsync(req, ct);

        if (status == "Completed" && !string.IsNullOrWhiteSpace(dto.Result))
        {
            await _laboratory.UpsertReportAsync(new LaboratoryReport
            {
                ReportCode = $"REP-{code.Replace("LAB-", "")}",
                LaboratoryRequestId = req.Id,
                PatientId = req.PatientId,
                ResultSummary = dto.Result.Trim(),
                ReportFileName = string.IsNullOrWhiteSpace(dto.ReportFile) ? $"{code.ToLowerInvariant()}-report.pdf" : dto.ReportFile.Trim(),
                UploadedByUserId = actor.UserId
            }, ct);
        }

        await _notifications.CreateAsync(new Notification
        {
            Title = "New Laboratory Request",
            Description = $"{req.TestName} requested for {pat.Name}",
            Page = "Laboratory",
            Severity = status == "Pending" ? "warning" : "info",
            TargetRoles = new() { "Administrator", "Manager", "Laboratory", "Doctor" }
        }, ct);

        return (await MapRequestsAsync(new List<LaboratoryRequest> { req }, ct))[0];
    }

    public async Task<LaboratoryRequestDto> UpdateRequestAsync(string idOrCode, LaboratoryRequestCreateDto dto, AuthUserDto actor, CancellationToken ct = default)
    {
        if (!RolePermissionsProvider.GetPermissions(actor.Role).CanUpdateLabStatus)
            throw new ForbiddenException("Only authorized Laboratory staff or Administrators can update lab tests/results.");

        var req = await _laboratory.GetRequestByCodeOrIdAsync(idOrCode, ct) ?? throw new NotFoundException("Laboratory request not found.");
        var status = string.IsNullOrWhiteSpace(dto.Status) ? req.Status : dto.Status.Trim();
        if (!HospitalConstants.LabStatuses.Contains(status))
            throw new ValidationException($"Invalid status. Allowed: {string.Join(", ", HospitalConstants.LabStatuses)}.");

        if (status == "Completed" && (string.IsNullOrWhiteSpace(dto.Result) || dto.Result.Trim() == "-"))
            throw new ValidationException("Please enter the test result before marking Completed.");

        if (!string.IsNullOrWhiteSpace(dto.Test)) req.TestName = dto.Test.Trim();
        if (!string.IsNullOrWhiteSpace(dto.Category)) req.Category = dto.Category.Trim();
        if (!string.IsNullOrWhiteSpace(dto.Priority)) req.Priority = dto.Priority.Trim();
        if (!string.IsNullOrWhiteSpace(dto.Date)) req.RequestDate = InputValidator.FormatDisplayDate(dto.Date);
        if (!string.IsNullOrWhiteSpace(dto.SampleDate)) req.SampleDate = InputValidator.FormatDisplayDate(dto.SampleDate);
        if (dto.Notes != null) req.Notes = dto.Notes.Trim();
        req.Status = status;

        await _laboratory.ReplaceRequestAsync(req.Id, req, ct);

        if (!string.IsNullOrWhiteSpace(dto.Result) || !string.IsNullOrWhiteSpace(dto.ReportFile))
        {
            await _laboratory.UpsertReportAsync(new LaboratoryReport
            {
                ReportCode = $"REP-{req.RequestCode.Replace("LAB-", "")}",
                LaboratoryRequestId = req.Id,
                PatientId = req.PatientId,
                ResultSummary = string.IsNullOrWhiteSpace(dto.Result) ? "-" : dto.Result.Trim(),
                ReportFileName = !string.IsNullOrWhiteSpace(dto.ReportFile)
                    ? dto.ReportFile.Trim()
                    : (status == "Completed" ? $"{req.RequestCode.ToLowerInvariant()}-report.pdf" : string.Empty),
                UploadedByUserId = actor.UserId,
                CompletedAtUtc = DateTime.UtcNow
            }, ct);
        }

        if (status == "Completed")
        {
            await _notifications.CreateAsync(new Notification
            {
                Title = "Lab Report Completed",
                Description = $"Report for {req.RequestCode} ({req.TestName}) is completed and linked to patient profile",
                Page = "Laboratory",
                Severity = "info",
                TargetRoles = new() { "Administrator", "Manager", "Laboratory", "Doctor" }
            }, ct);
        }

        return (await MapRequestsAsync(new List<LaboratoryRequest> { req }, ct))[0];
    }

    public async Task<LaboratoryRequestDto> UpdateStatusAsync(string idOrCode, string status, AuthUserDto actor, CancellationToken ct = default)
    {
        if (!RolePermissionsProvider.GetPermissions(actor.Role).CanUpdateLabStatus)
            throw new ForbiddenException("Only authorized Laboratory staff or Administrators can update test status.");

        if (!HospitalConstants.LabStatuses.Contains(status))
            throw new ValidationException($"Invalid status '{status}'. Must be Pending, Sample Collected, Processing, or Completed.");

        var req = await _laboratory.GetRequestByCodeOrIdAsync(idOrCode, ct) ?? throw new NotFoundException("Laboratory request not found.");
        req.Status = status;
        await _laboratory.ReplaceRequestAsync(req.Id, req, ct);
        return (await MapRequestsAsync(new List<LaboratoryRequest> { req }, ct))[0];
    }

    public async Task<LaboratoryRequestDto> AddReportAsync(string idOrCode, LabReportUploadDto dto, AuthUserDto actor, CancellationToken ct = default)
    {
        if (!RolePermissionsProvider.GetPermissions(actor.Role).CanUpdateLabStatus)
            throw new ForbiddenException("Only authorized Laboratory staff or Administrators can upload lab reports.");

        InputValidator.ValidateRequired(dto.Result, "Test Result");
        var req = await _laboratory.GetRequestByCodeOrIdAsync(idOrCode, ct) ?? throw new NotFoundException("Laboratory request not found.");
        req.Status = "Completed";
        if (!string.IsNullOrWhiteSpace(dto.Notes)) req.Notes = dto.Notes.Trim();
        await _laboratory.ReplaceRequestAsync(req.Id, req, ct);

        await _laboratory.UpsertReportAsync(new LaboratoryReport
        {
            ReportCode = $"REP-{req.RequestCode.Replace("LAB-", "")}",
            LaboratoryRequestId = req.Id,
            PatientId = req.PatientId,
            ResultSummary = dto.Result.Trim(),
            ReportFileName = string.IsNullOrWhiteSpace(dto.ReportFile) ? $"{req.RequestCode.ToLowerInvariant()}-report.pdf" : dto.ReportFile.Trim(),
            ReportFileContent = dto.ReportFileContent ?? string.Empty,
            UploadedByUserId = actor.UserId,
            CompletedAtUtc = DateTime.UtcNow
        }, ct);

        return (await MapRequestsAsync(new List<LaboratoryRequest> { req }, ct))[0];
    }

    private async Task<List<LaboratoryRequestDto>> MapRequestsAsync(List<LaboratoryRequest> list, CancellationToken ct)
    {
        var patients = (await _patients.GetAllAsync(ct)).ToDictionary(p => p.Id, p => p.Name);
        var doctors = (await _doctors.GetAllAsync(ct)).ToDictionary(d => d.Id, d => d.Name);
        var reports = (await _laboratory.GetAllReportsAsync(ct)).ToDictionary(r => r.LaboratoryRequestId, r => r);

        return list.OrderByDescending(r => r.CreatedAtUtc).Select(r =>
        {
            reports.TryGetValue(r.Id, out var rep);
            return new LaboratoryRequestDto
            {
                ObjectId = r.Id,
                Id = r.RequestCode,
                PatientId = r.PatientId,
                Patient = patients.GetValueOrDefault(r.PatientId, "Patient"),
                DoctorId = r.DoctorId,
                OrderedBy = doctors.GetValueOrDefault(r.DoctorId, "Doctor"),
                Test = r.TestName,
                Category = r.Category,
                Date = r.RequestDate,
                SampleDate = r.SampleDate,
                Priority = r.Priority,
                Status = r.Status,
                Result = rep?.ResultSummary ?? "-",
                ReportFile = rep?.ReportFileName ?? string.Empty,
                Notes = r.Notes
            };
        }).ToList();
    }
}

public class ReportService : IReportService
{
    private readonly IPatientService _patients;
    private readonly IDoctorService _doctors;
    private readonly IAppointmentService _appointments;
    private readonly IAdmissionService _admissions;
    private readonly IBillingService _billing;
    private readonly IPharmacyService _pharmacy;
    private readonly ILaboratoryService _laboratory;

    public ReportService(
        IPatientService patients,
        IDoctorService doctors,
        IAppointmentService appointments,
        IAdmissionService admissions,
        IBillingService billing,
        IPharmacyService pharmacy,
        ILaboratoryService laboratory)
    {
        _patients = patients;
        _doctors = doctors;
        _appointments = appointments;
        _admissions = admissions;
        _billing = billing;
        _pharmacy = pharmacy;
        _laboratory = laboratory;
    }

    private static void EnsureReportAccess(AuthUserDto actor, string category)
    {
        if (actor.Role == "Administrator" || actor.Role == "Manager") return;
        if (actor.Role == "Billing" && category is "Revenue" or "Summary") return;
        if (actor.Role == "Pharmacy" && category is "Pharmacy" or "Summary") return;
        throw new ForbiddenException($"{actor.Role} role is not permitted to access {category} reports.");
    }

    private static bool InDateRange(string dateText, string? fromDate, string? toDate)
    {
        if (string.IsNullOrWhiteSpace(fromDate) && string.IsNullOrWhiteSpace(toDate)) return true;
        var dt = InputValidator.TryParseDate(dateText);
        if (!dt.HasValue) return true;
        var from = InputValidator.TryParseDate(fromDate);
        var to = InputValidator.TryParseDate(toDate);
        if (from.HasValue && dt.Value < from.Value) return false;
        if (to.HasValue && dt.Value > to.Value) return false;
        return true;
    }

    public async Task<ReportsSummaryDto> GetSummaryAsync(AuthUserDto actor, string? fromDate, string? toDate, CancellationToken ct = default)
    {
        EnsureReportAccess(actor, "Summary");
        var summary = new ReportsSummaryDto();

        if (actor.Role is "Administrator" or "Manager")
        {
            var pats = (await _patients.GetAllAsync(actor, null, null, ct)).Where(p => InDateRange(p.Admitted, fromDate, toDate)).ToList();
            var apts = (await _appointments.GetAllAsync(actor, null, null, ct)).Where(a => InDateRange(a.IsoDate, fromDate, toDate)).ToList();
            var labs = (await _laboratory.GetAllRequestsAsync(actor, ct)).Where(l => InDateRange(l.Date, fromDate, toDate)).ToList();
            summary.TotalPatients = pats.Count;
            summary.CriticalPatients = pats.Count(p => p.Status == "Critical");
            summary.TotalAppointments = apts.Count;
            summary.ConfirmedAppointments = apts.Count(a => a.Status == "Confirmed");
            summary.CompletedLabsCount = labs.Count(l => l.Status == "Completed");
        }

        if (actor.Role is "Administrator" or "Manager" or "Billing")
        {
            var invs = (await _billing.GetAllInvoicesAsync(actor, ct)).Where(i => InDateRange(i.Date, fromDate, toDate)).ToList();
            summary.TotalBilledInr = invs.Sum(i => i.Total);
            summary.TotalCollectedInr = invs.Sum(i => i.Status == "Paid" ? i.Total : i.Insurance);
            summary.TotalOutstandingInr = invs.Sum(i => i.Balance);
        }

        if (actor.Role is "Administrator" or "Manager" or "Pharmacy")
        {
            var meds = await _pharmacy.GetAllAsync(actor, ct);
            summary.PharmacyInventoryValueInr = meds.Sum(m => m.Stock * m.Price);
            summary.LowStockCount = meds.Count(m => m.Stock <= m.Reorder);
        }

        return summary;
    }

    public async Task<List<PatientDto>> GetPatientReportAsync(AuthUserDto actor, string? fromDate, string? toDate, CancellationToken ct = default)
    {
        EnsureReportAccess(actor, "Patients");
        var list = await _patients.GetAllAsync(actor, null, null, ct);
        return list.Where(p => InDateRange(p.Admitted, fromDate, toDate)).ToList();
    }

    public Task<List<DoctorDto>> GetDoctorReportAsync(AuthUserDto actor, CancellationToken ct = default)
    {
        EnsureReportAccess(actor, "Doctors");
        return _doctors.GetAllAsync(null, ct);
    }

    public async Task<List<AppointmentDto>> GetAppointmentReportAsync(AuthUserDto actor, string? fromDate, string? toDate, CancellationToken ct = default)
    {
        EnsureReportAccess(actor, "Appointments");
        var list = await _appointments.GetAllAsync(actor, null, null, ct);
        return list.Where(a => InDateRange(a.IsoDate, fromDate, toDate)).ToList();
    }

    public async Task<List<AdmissionDto>> GetAdmissionReportAsync(AuthUserDto actor, string? fromDate, string? toDate, CancellationToken ct = default)
    {
        EnsureReportAccess(actor, "Admissions");
        var list = await _admissions.GetAllAsync(actor, null, ct);
        return list.Where(a => InDateRange(a.Admitted, fromDate, toDate)).ToList();
    }

    public async Task<List<InvoiceDto>> GetRevenueReportAsync(AuthUserDto actor, string? fromDate, string? toDate, CancellationToken ct = default)
    {
        EnsureReportAccess(actor, "Revenue");
        var list = await _billing.GetAllInvoicesAsync(actor, ct);
        return list.Where(i => InDateRange(i.Date, fromDate, toDate)).ToList();
    }

    public Task<List<MedicineDto>> GetPharmacyReportAsync(AuthUserDto actor, CancellationToken ct = default)
    {
        EnsureReportAccess(actor, "Pharmacy");
        return _pharmacy.GetAllAsync(actor, ct);
    }

    public async Task<List<LaboratoryRequestDto>> GetLaboratoryReportAsync(AuthUserDto actor, string? fromDate, string? toDate, CancellationToken ct = default)
    {
        EnsureReportAccess(actor, "Laboratory");
        var list = await _laboratory.GetAllRequestsAsync(actor, ct);
        return list.Where(l => InDateRange(l.Date, fromDate, toDate)).ToList();
    }
}

public class NotificationService : INotificationService
{
    private readonly INotificationRepository _notifications;

    public NotificationService(INotificationRepository notifications)
    {
        _notifications = notifications;
    }

    public async Task<List<NotificationDto>> GetForUserAsync(AuthUserDto actor, bool unreadOnly = false, CancellationToken ct = default)
    {
        var items = await _notifications.GetForUserAsync(actor.UserId, actor.Role, ct);
        var mapped = items.Select(n => new NotificationDto
        {
            Id = n.Id,
            Title = n.Title,
            Description = n.Description,
            Time = n.CreatedAtUtc.ToString("MMM d, hh:mm tt"),
            Page = n.Page,
            Severity = n.Severity,
            IsRead = n.IsRead || n.ReadByUserIds.Contains(actor.UserId),
            CreatedAtUtc = n.CreatedAtUtc
        });
        return unreadOnly ? mapped.Where(n => !n.IsRead).ToList() : mapped.ToList();
    }

    public async Task<NotificationDto> CreateAsync(CreateNotificationDto dto, CancellationToken ct = default)
    {
        InputValidator.ValidateRequired(dto.Title, "Title");
        var entity = new Notification
        {
            Title = dto.Title.Trim(),
            Description = (dto.Description ?? "").Trim(),
            Page = string.IsNullOrWhiteSpace(dto.Page) ? "Dashboard" : dto.Page.Trim(),
            Severity = string.IsNullOrWhiteSpace(dto.Severity) ? "info" : dto.Severity.Trim(),
            TargetUserId = dto.TargetUserId ?? string.Empty,
            TargetRoles = dto.TargetRoles ?? new List<string>()
        };
        await _notifications.CreateAsync(entity, ct);
        return new NotificationDto
        {
            Id = entity.Id,
            Title = entity.Title,
            Description = entity.Description,
            Time = "Just now",
            Page = entity.Page,
            Severity = entity.Severity,
            IsRead = false,
            CreatedAtUtc = entity.CreatedAtUtc
        };
    }

    public Task MarkAsReadAsync(string id, AuthUserDto actor, CancellationToken ct = default)
        => _notifications.MarkAsReadAsync(id, actor.UserId, ct);

    public Task MarkAllAsReadAsync(AuthUserDto actor, CancellationToken ct = default)
        => _notifications.MarkAllAsReadAsync(actor.UserId, actor.Role, ct);
}

public class SettingsService : ISettingsService
{
    private readonly ISettingsRepository _settings;

    public SettingsService(ISettingsRepository settings)
    {
        _settings = settings;
    }

    public async Task<HospitalBrandingDto> GetPublicBrandingAsync(CancellationToken ct = default)
    {
        var s = await _settings.GetOrCreateAsync(ct);
        return new HospitalBrandingDto
        {
            Name = s.HospitalName,
            Address = s.Address,
            Phone = s.Phone,
            Email = s.Email,
            LogoText = s.LogoText
        };
    }

    public async Task<HospitalSettingsDto> GetSettingsAsync(AuthUserDto actor, CancellationToken ct = default)
    {
        var s = await _settings.GetOrCreateAsync(ct);
        return MapSettings(s);
    }

    public async Task<HospitalSettingsDto> UpdateSettingsAsync(HospitalSettingsDto dto, AuthUserDto actor, CancellationToken ct = default)
    {
        if (actor.Role != "Administrator" && actor.Role != "Manager")
            throw new ForbiddenException("Only Administrators or Managers can update hospital settings.");

        InputValidator.ValidateRequired(dto.Hospital.Name, "Hospital Name");
        InputValidator.ValidateEmail(dto.Hospital.Email, "Hospital Email");

        var current = await _settings.GetOrCreateAsync(ct);
        current.HospitalName = dto.Hospital.Name.Trim();
        current.Address = dto.Hospital.Address.Trim();
        current.Phone = dto.Hospital.Phone.Trim();
        current.Email = dto.Hospital.Email.Trim();
        current.LogoText = string.IsNullOrWhiteSpace(dto.Hospital.LogoText) ? "❤" : dto.Hospital.LogoText.Trim();

        current.Currency = HospitalConstants.CurrencyCode;
        current.CurrencySymbol = HospitalConstants.CurrencySymbol;
        current.DateFormat = string.IsNullOrWhiteSpace(dto.Preferences.DateFormat) ? "MMM D, YYYY" : dto.Preferences.DateFormat;
        current.NotifyLowStock = dto.Preferences.NotifyLowStock;
        current.NotifyPendingLabs = dto.Preferences.NotifyPendingLabs;
        current.NotifyPendingPayments = dto.Preferences.NotifyPendingPayments;
        current.NotifyAppointments = dto.Preferences.NotifyAppointments;
        current.CompactTables = dto.Preferences.CompactTables;

        if (actor.Role == "Administrator")
        {
            if (int.TryParse(dto.Security.SessionTimeout, out var timeout) && timeout > 0)
                current.SessionTimeoutMinutes = timeout;
            current.TwoFactorEnabled = dto.Security.TwoFactorEnabled;
        }

        await _settings.SaveAsync(current, ct);
        return MapSettings(current);
    }

    private static HospitalSettingsDto MapSettings(HospitalSettings s) => new()
    {
        Hospital = new HospitalBrandingDto
        {
            Name = s.HospitalName,
            Address = s.Address,
            Phone = s.Phone,
            Email = s.Email,
            LogoText = s.LogoText
        },
        Preferences = new SettingsPreferencesDto
        {
            Currency = s.Currency,
            CurrencySymbol = s.CurrencySymbol,
            DateFormat = s.DateFormat,
            NotifyLowStock = s.NotifyLowStock,
            NotifyPendingLabs = s.NotifyPendingLabs,
            NotifyPendingPayments = s.NotifyPendingPayments,
            NotifyAppointments = s.NotifyAppointments,
            CompactTables = s.CompactTables
        },
        Security = new SettingsSecurityDto
        {
            SessionTimeout = s.SessionTimeoutMinutes.ToString(),
            TwoFactorEnabled = s.TwoFactorEnabled,
            PasswordUpdatedAt = s.PasswordUpdatedAt
        }
    };
}
