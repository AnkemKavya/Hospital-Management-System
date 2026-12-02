using MediReach.Business.DTOs;
using MediReach.Business.Interfaces;
using MediReach.Business.Validators;
using MediReach.Data.Interfaces;
using MediReach.Models.Entities;
using MongoDB.Driver;

namespace MediReach.Business.Services;

public class AppointmentService : IAppointmentService
{
    private readonly IAppointmentRepository _appointments;
    private readonly IPatientRepository _patients;
    private readonly IDoctorRepository _doctors;
    private readonly IDepartmentRepository _departments;
    private readonly IDoctorService _doctorService;
    private readonly INotificationRepository _notifications;

    public AppointmentService(
        IAppointmentRepository appointments,
        IPatientRepository patients,
        IDoctorRepository doctors,
        IDepartmentRepository departments,
        IDoctorService doctorService,
        INotificationRepository notifications)
    {
        _appointments = appointments;
        _patients = patients;
        _doctors = doctors;
        _departments = departments;
        _doctorService = doctorService;
        _notifications = notifications;
    }

    public async Task<List<AppointmentDto>> GetAllAsync(AuthUserDto actor, string? department, string? status, CancellationToken ct = default)
    {
        var perms = RolePermissionsProvider.GetPermissions(actor.Role);
        if (!perms.Pages.Contains("Appointments"))
            throw new ForbiddenException($"{actor.Role} role does not have access to Appointments.");

        var list = actor.Role == "Doctor"
            ? await _appointments.GetByDoctorIdAsync(actor.LinkedEntityId, ct)
            : await _appointments.GetAllAsync(ct);

        if (!string.IsNullOrWhiteSpace(department) && department != "All")
            list = list.Where(a => string.Equals(a.DepartmentName, department, StringComparison.OrdinalIgnoreCase)).ToList();

        if (!string.IsNullOrWhiteSpace(status) && status != "All")
            list = list.Where(a => string.Equals(a.Status, status, StringComparison.OrdinalIgnoreCase)).ToList();

        return await MapListAsync(list, ct);
    }

    public async Task<AppointmentDto> GetByIdAsync(string idOrCode, AuthUserDto actor, CancellationToken ct = default)
    {
        var apt = await _appointments.GetByCodeOrIdAsync(idOrCode, ct) ?? throw new NotFoundException("Appointment not found.");
        if (actor.Role == "Doctor" && apt.DoctorId != actor.LinkedEntityId)
            throw new ForbiddenException("Doctors can only view their own appointments.");

        var mapped = await MapListAsync(new List<Appointment> { apt }, ct);
        return mapped[0];
    }

    public async Task<List<AppointmentDto>> GetByPatientAsync(string patientIdOrCode, AuthUserDto actor, CancellationToken ct = default)
    {
        var pat = await _patients.GetByCodeOrIdAsync(patientIdOrCode, ct)
                  ?? await _patients.GetByNameAsync(patientIdOrCode, ct)
                  ?? throw new NotFoundException("Patient not found.");
        var list = await _appointments.GetByPatientIdAsync(pat.Id, ct);
        if (actor.Role == "Doctor")
            list = list.Where(a => a.DoctorId == actor.LinkedEntityId || pat.AssignedDoctorId == actor.LinkedEntityId).ToList();
        return await MapListAsync(list, ct);
    }

    public Task<List<AppointmentDto>> GetByDoctorAsync(string doctorIdOrCode, AuthUserDto actor, CancellationToken ct = default)
        => _doctorService.GetDoctorAppointmentsAsync(doctorIdOrCode, actor, ct);

    public Task<DoctorAvailabilityResponseDto> CheckAvailableSlotsAsync(string doctorIdOrName, string? date, CancellationToken ct = default)
        => _doctorService.GetAvailabilityAsync(doctorIdOrName, date, ct);

    public async Task<AppointmentDto> BookAsync(AppointmentBookDto dto, AuthUserDto actor, CancellationToken ct = default)
    {
        var perms = RolePermissionsProvider.GetPermissions(actor.Role);
        if (!perms.CanScheduleAppointments)
            throw new ForbiddenException("You do not have permission to schedule appointments.");

        InputValidator.ValidateRequired(dto.Time, "Time Slot");

        var patient = await ResolvePatientAsync(dto.PatientId, dto.Patient, ct);
        var doctor = await ResolveDoctorAsync(dto.DoctorId, dto.Doctor, ct);
        var isoDate = InputValidator.NormalizeIsoDate(dto.Date, "2026-09-12");

        var availability = await _doctorService.GetAvailabilityAsync(doctor.Id, isoDate, ct);
        if (availability.IsOnLeave)
            throw new ConflictException($"{doctor.Name} is currently On Leave on {InputValidator.FormatDisplayDate(isoDate)}.");
        if (availability.IsUnavailable)
            throw new ValidationException($"{doctor.Name} is unavailable on {InputValidator.FormatDisplayDate(isoDate)}.");
        if (!availability.IsWorkingDay)
            throw new ValidationException($"{doctor.Name} does not work on {InputValidator.FormatDisplayDate(isoDate)} ({doctor.WorkingDays}).");

        var slotMatch = availability.SlotDetails.FirstOrDefault(s => s.Time.Equals(dto.Time.Trim(), StringComparison.OrdinalIgnoreCase));
        if (slotMatch == null)
            throw new ValidationException($"Selected time slot '{dto.Time}' is outside {doctor.Name}'s working schedule.");
        if (slotMatch.Status == "Booked")
            throw new ConflictException($"{doctor.Name} is already booked at {dto.Time} on {InputValidator.FormatDisplayDate(isoDate)}.");

        var conflict = await _appointments.FindSlotConflictAsync(doctor.Id, isoDate, slotMatch.Time, null, ct);
        if (conflict != null)
            throw new ConflictException($"{doctor.Name} is already booked at {slotMatch.Time} on {InputValidator.FormatDisplayDate(isoDate)}.");

        var deptName = string.IsNullOrWhiteSpace(dto.Department) ? doctor.DepartmentName : dto.Department.Trim();
        var dept = await _departments.GetByNameAsync(deptName, ct);

        var all = await _appointments.GetAllAsync(ct);
        var code = !string.IsNullOrWhiteSpace(dto.Id) ? dto.Id.Trim() : InputValidator.NextCode(all, a => a.AppointmentCode, "APT-", 201, 3);

        var apt = new Appointment
        {
            AppointmentCode = code,
            PatientId = patient.Id,
            DoctorId = doctor.Id,
            DepartmentId = dept?.Id ?? doctor.DepartmentId,
            DepartmentName = deptName,
            AppointmentDate = isoDate,
            TimeSlot = slotMatch.Time,
            Type = string.IsNullOrWhiteSpace(dto.Type) ? "Consultation" : dto.Type.Trim(),
            Reason = (dto.Reason ?? "").Trim(),
            Status = string.IsNullOrWhiteSpace(dto.Status) ? "Confirmed" : dto.Status.Trim()
        };

        try
        {
            await _appointments.CreateAsync(apt, ct);
        }
        catch (MongoWriteException ex) when (ex.WriteError?.Category == ServerErrorCategory.DuplicateKey)
        {
            throw new ConflictException($"{doctor.Name} is already booked at {slotMatch.Time} on {InputValidator.FormatDisplayDate(isoDate)}.");
        }

        if (dto.AssignDoctorToPatient)
        {
            patient.AssignedDoctorId = doctor.Id;
            patient.AssignedDoctorName = doctor.Name;
            patient.UpdatedAtUtc = DateTime.UtcNow;
            await _patients.ReplaceAsync(patient.Id, patient, ct);
        }

        await _notifications.CreateAsync(new Notification
        {
            Title = "Appointment Booked",
            Description = $"{patient.Name} with {doctor.Name} ({deptName}) on {InputValidator.FormatDisplayDate(isoDate)} at {slotMatch.Time}",
            Page = "Appointments",
            Severity = "info",
            TargetRoles = new() { "Administrator", "Manager", "Receptionist", "Doctor" }
        }, ct);

        return (await MapListAsync(new List<Appointment> { apt }, ct))[0];
    }

    public async Task<AppointmentDto> UpdateAsync(string idOrCode, AppointmentBookDto dto, AuthUserDto actor, CancellationToken ct = default)
    {
        var perms = RolePermissionsProvider.GetPermissions(actor.Role);
        if (!perms.CanScheduleAppointments)
            throw new ForbiddenException("Permission denied.");

        var apt = await _appointments.GetByCodeOrIdAsync(idOrCode, ct) ?? throw new NotFoundException("Appointment not found.");
        if (actor.Role == "Doctor" && apt.DoctorId != actor.LinkedEntityId)
            throw new ForbiddenException("Doctors can only modify their own appointments.");

        var nextDoc = !string.IsNullOrWhiteSpace(dto.DoctorId) || !string.IsNullOrWhiteSpace(dto.Doctor)
            ? await ResolveDoctorAsync(dto.DoctorId, dto.Doctor, ct)
            : await _doctors.GetByIdAsync(apt.DoctorId, ct) ?? throw new NotFoundException("Doctor not found.");

        var nextDate = !string.IsNullOrWhiteSpace(dto.Date) ? InputValidator.NormalizeIsoDate(dto.Date, apt.AppointmentDate) : apt.AppointmentDate;
        var nextTime = !string.IsNullOrWhiteSpace(dto.Time) ? dto.Time.Trim() : apt.TimeSlot;
        var nextStatus = !string.IsNullOrWhiteSpace(dto.Status) ? dto.Status.Trim() : apt.Status;

        if (nextStatus != "Cancelled" && (nextDoc.Id != apt.DoctorId || nextDate != apt.AppointmentDate || nextTime != apt.TimeSlot))
        {
            var conflict = await _appointments.FindSlotConflictAsync(nextDoc.Id, nextDate, nextTime, apt.Id, ct);
            if (conflict != null)
                throw new ConflictException($"{nextDoc.Name} is already booked at {nextTime} on {InputValidator.FormatDisplayDate(nextDate)}.");
        }

        if (!string.IsNullOrWhiteSpace(dto.PatientId) || !string.IsNullOrWhiteSpace(dto.Patient))
        {
            var pat = await ResolvePatientAsync(dto.PatientId, dto.Patient, ct);
            apt.PatientId = pat.Id;
        }
        apt.DoctorId = nextDoc.Id;
        apt.DepartmentName = string.IsNullOrWhiteSpace(dto.Department) ? nextDoc.DepartmentName : dto.Department.Trim();
        apt.AppointmentDate = nextDate;
        apt.TimeSlot = nextTime;
        if (!string.IsNullOrWhiteSpace(dto.Type)) apt.Type = dto.Type.Trim();
        if (dto.Reason != null) apt.Reason = dto.Reason.Trim();
        apt.Status = nextStatus;

        try
        {
            await _appointments.ReplaceAsync(apt.Id, apt, ct);
        }
        catch (MongoWriteException ex) when (ex.WriteError?.Category == ServerErrorCategory.DuplicateKey)
        {
            throw new ConflictException($"{nextDoc.Name} is already booked at {nextTime} on {InputValidator.FormatDisplayDate(nextDate)}.");
        }

        return (await MapListAsync(new List<Appointment> { apt }, ct))[0];
    }

    public async Task<AppointmentDto> CancelAsync(string idOrCode, AuthUserDto actor, CancellationToken ct = default)
    {
        var perms = RolePermissionsProvider.GetPermissions(actor.Role);
        if (!perms.CanScheduleAppointments)
            throw new ForbiddenException("Permission denied.");

        var apt = await _appointments.GetByCodeOrIdAsync(idOrCode, ct) ?? throw new NotFoundException("Appointment not found.");
        if (actor.Role == "Doctor" && apt.DoctorId != actor.LinkedEntityId)
            throw new ForbiddenException("Doctors can only cancel their own appointments.");

        apt.Status = "Cancelled";
        await _appointments.ReplaceAsync(apt.Id, apt, ct);

        await _notifications.CreateAsync(new Notification
        {
            Title = "Appointment Cancelled",
            Description = $"Appointment {apt.AppointmentCode} was cancelled",
            Page = "Appointments",
            Severity = "warning",
            TargetRoles = new() { "Administrator", "Manager", "Receptionist", "Doctor" }
        }, ct);

        return (await MapListAsync(new List<Appointment> { apt }, ct))[0];
    }

    private async Task<Patient> ResolvePatientAsync(string? patientId, string? patientName, CancellationToken ct)
    {
        if (!string.IsNullOrWhiteSpace(patientId))
        {
            var p = await _patients.GetByCodeOrIdAsync(patientId, ct);
            if (p != null) return p;
        }
        if (!string.IsNullOrWhiteSpace(patientName))
        {
            var p = await _patients.GetByNameAsync(patientName, ct);
            if (p != null) return p;
        }
        throw new NotFoundException("Valid patient selection is required.");
    }

    private async Task<Doctor> ResolveDoctorAsync(string? doctorId, string? doctorName, CancellationToken ct)
    {
        if (!string.IsNullOrWhiteSpace(doctorId))
        {
            var d = await _doctors.GetByCodeOrIdAsync(doctorId, ct);
            if (d != null) return d;
        }
        if (!string.IsNullOrWhiteSpace(doctorName))
        {
            var d = await _doctors.GetByNameAsync(doctorName, ct);
            if (d != null) return d;
        }
        throw new NotFoundException("Valid doctor selection is required.");
    }

    private async Task<List<AppointmentDto>> MapListAsync(List<Appointment> list, CancellationToken ct)
    {
        var patients = (await _patients.GetAllAsync(ct)).ToDictionary(p => p.Id, p => p.Name);
        var doctors = (await _doctors.GetAllAsync(ct)).ToDictionary(d => d.Id, d => d.Name);

        return list.OrderByDescending(a => a.CreatedAtUtc).Select(a => new AppointmentDto
        {
            ObjectId = a.Id,
            Id = a.AppointmentCode,
            PatientId = a.PatientId,
            Patient = patients.GetValueOrDefault(a.PatientId, "Patient"),
            DoctorId = a.DoctorId,
            Doctor = doctors.GetValueOrDefault(a.DoctorId, "Doctor"),
            DepartmentId = a.DepartmentId,
            Department = a.DepartmentName,
            Date = InputValidator.FormatDisplayDate(a.AppointmentDate),
            IsoDate = a.AppointmentDate,
            Time = a.TimeSlot,
            Type = a.Type,
            Reason = a.Reason,
            Status = a.Status
        }).ToList();
    }
}

public class AdmissionService : IAdmissionService
{
    private readonly IAdmissionRepository _admissions;
    private readonly IPatientRepository _patients;
    private readonly IDoctorRepository _doctors;
    private readonly INotificationRepository _notifications;

    public AdmissionService(
        IAdmissionRepository admissions,
        IPatientRepository patients,
        IDoctorRepository doctors,
        INotificationRepository notifications)
    {
        _admissions = admissions;
        _patients = patients;
        _doctors = doctors;
        _notifications = notifications;
    }

    public async Task<List<AdmissionDto>> GetAllAsync(AuthUserDto actor, string? category, CancellationToken ct = default)
    {
        var perms = RolePermissionsProvider.GetPermissions(actor.Role);
        if (!perms.Pages.Contains("Admissions") && actor.Role != "Doctor")
            throw new ForbiddenException($"{actor.Role} role cannot access ward admissions.");

        var list = await _admissions.GetAllAsync(ct);

        if (actor.Role == "Doctor")
        {
            list = list.Where(a => a.DoctorId == actor.LinkedEntityId).ToList();
        }
        else if (actor.Role == "Nursing")
        {
            var wardTarget = (actor.AssignedWard ?? "General Ward").ToLowerInvariant();
            list = list.Where(a =>
            {
                var cat = (a.AdmissionCategory ?? a.Ward ?? "").ToLowerInvariant();
                return wardTarget.Contains("general")
                    ? (cat.Contains("general") || cat.Contains("women") || cat.Contains("men"))
                    : cat.Contains(wardTarget);
            }).ToList();
        }

        if (!string.IsNullOrWhiteSpace(category) && category != "All Admissions" && category != "All")
            list = list.Where(a => string.Equals(a.AdmissionCategory, category, StringComparison.OrdinalIgnoreCase)).ToList();

        return await MapListAsync(list, ct);
    }

    public async Task<AdmissionDto> GetByIdAsync(string idOrCode, AuthUserDto actor, CancellationToken ct = default)
    {
        var adm = await _admissions.GetByCodeOrIdAsync(idOrCode, ct) ?? throw new NotFoundException("Admission not found.");
        return (await MapListAsync(new List<Admission> { adm }, ct))[0];
    }

    public async Task<AdmissionDto> AdmitAsync(AdmissionUpsertDto dto, AuthUserDto actor, CancellationToken ct = default)
    {
        if (!RolePermissionsProvider.GetPermissions(actor.Role).CanManageAdmissions)
            throw new ForbiddenException("Only authorized staff can admit patients.");

        InputValidator.ValidateRequired(dto.Condition, "Diagnosis");
        var pat = (!string.IsNullOrWhiteSpace(dto.PatientId) ? await _patients.GetByCodeOrIdAsync(dto.PatientId, ct) : null)
                  ?? (!string.IsNullOrWhiteSpace(dto.Patient) ? await _patients.GetByNameAsync(dto.Patient, ct) : null)
                  ?? throw new NotFoundException("Patient not found.");
        var doc = (!string.IsNullOrWhiteSpace(dto.DoctorId) ? await _doctors.GetByCodeOrIdAsync(dto.DoctorId, ct) : null)
                  ?? (!string.IsNullOrWhiteSpace(dto.Doctor) ? await _doctors.GetByNameAsync(dto.Doctor, ct) : null)
                  ?? throw new NotFoundException("Doctor not found.");

        var all = await _admissions.GetAllAsync(ct);
        var code = !string.IsNullOrWhiteSpace(dto.Id) ? dto.Id.Trim() : InputValidator.NextCode(all, a => a.AdmissionCode, "ADM-", 101, 3);
        var category = string.IsNullOrWhiteSpace(dto.AdmissionCategory) ? "General Ward" : dto.AdmissionCategory.Trim();

        var adm = new Admission
        {
            AdmissionCode = code,
            PatientId = pat.Id,
            DoctorId = doc.Id,
            Condition = dto.Condition.Trim(),
            AdmissionCategory = category,
            Ward = InputValidator.CategoryToWardBucket(category),
            Department = string.IsNullOrWhiteSpace(dto.Department) ? "General Medicine" : dto.Department.Trim(),
            Room = string.IsNullOrWhiteSpace(dto.Room) ? $"R-{201 + all.Count}" : dto.Room.Trim(),
            Bed = string.IsNullOrWhiteSpace(dto.Bed) ? $"B-{10 + all.Count * 3}" : dto.Bed.Trim(),
            AdmittedDate = InputValidator.FormatDisplayDate(dto.Admitted ?? "2026-09-11"),
            Days = dto.Days > 0 ? dto.Days : 1,
            Status = string.IsNullOrWhiteSpace(dto.Status) ? "Active" : dto.Status.Trim(),
            DischargeDate = (dto.DischargeDate ?? "").Trim(),
            DischargeNotes = (dto.DischargeNotes ?? "").Trim()
        };

        await _admissions.CreateAsync(adm, ct);

        await _notifications.CreateAsync(new Notification
        {
            Title = "New Patient Admission",
            Description = $"{pat.Name} admitted to {adm.AdmissionCategory} ({adm.Bed})",
            Page = "Admissions",
            Severity = adm.Status == "Critical" ? "danger" : "info",
            TargetRoles = new() { "Administrator", "Manager", "Nursing", "Receptionist", "Doctor" }
        }, ct);

        return (await MapListAsync(new List<Admission> { adm }, ct))[0];
    }

    public async Task<AdmissionDto> UpdateAsync(string idOrCode, AdmissionUpsertDto dto, AuthUserDto actor, CancellationToken ct = default)
    {
        if (!RolePermissionsProvider.GetPermissions(actor.Role).CanManageAdmissions)
            throw new ForbiddenException("Permission denied.");

        var adm = await _admissions.GetByCodeOrIdAsync(idOrCode, ct) ?? throw new NotFoundException("Admission not found.");

        if (!string.IsNullOrWhiteSpace(dto.Condition)) adm.Condition = dto.Condition.Trim();
        if (!string.IsNullOrWhiteSpace(dto.AdmissionCategory))
        {
            adm.AdmissionCategory = dto.AdmissionCategory.Trim();
            adm.Ward = InputValidator.CategoryToWardBucket(adm.AdmissionCategory);
        }
        if (!string.IsNullOrWhiteSpace(dto.Department)) adm.Department = dto.Department.Trim();
        if (!string.IsNullOrWhiteSpace(dto.Room)) adm.Room = dto.Room.Trim();
        if (!string.IsNullOrWhiteSpace(dto.Bed)) adm.Bed = dto.Bed.Trim();
        if (dto.Days > 0) adm.Days = dto.Days;
        if (!string.IsNullOrWhiteSpace(dto.Status)) adm.Status = dto.Status.Trim();
        if (!string.IsNullOrWhiteSpace(dto.DischargeDate)) adm.DischargeDate = InputValidator.FormatDisplayDate(dto.DischargeDate);
        if (dto.DischargeNotes != null) adm.DischargeNotes = dto.DischargeNotes.Trim();

        if (!string.IsNullOrWhiteSpace(dto.DoctorId) || !string.IsNullOrWhiteSpace(dto.Doctor))
        {
            var doc = !string.IsNullOrWhiteSpace(dto.DoctorId)
                ? await _doctors.GetByCodeOrIdAsync(dto.DoctorId, ct)
                : await _doctors.GetByNameAsync(dto.Doctor!, ct);
            if (doc != null) adm.DoctorId = doc.Id;
        }

        await _admissions.ReplaceAsync(adm.Id, adm, ct);
        return (await MapListAsync(new List<Admission> { adm }, ct))[0];
    }

    public async Task<AdmissionDto> DischargeAsync(string idOrCode, DischargeDto dto, AuthUserDto actor, CancellationToken ct = default)
    {
        if (!RolePermissionsProvider.GetPermissions(actor.Role).CanManageAdmissions)
            throw new ForbiddenException("Permission denied.");

        var adm = await _admissions.GetByCodeOrIdAsync(idOrCode, ct) ?? throw new NotFoundException("Admission not found.");
        adm.Status = "Discharged";
        adm.DischargeDate = InputValidator.FormatDisplayDate(dto.DischargeDate ?? DateTime.UtcNow.ToString("yyyy-MM-dd"));
        if (!string.IsNullOrWhiteSpace(dto.DischargeNotes)) adm.DischargeNotes = dto.DischargeNotes.Trim();

        await _admissions.ReplaceAsync(adm.Id, adm, ct);
        return (await MapListAsync(new List<Admission> { adm }, ct))[0];
    }

    private async Task<List<AdmissionDto>> MapListAsync(List<Admission> list, CancellationToken ct)
    {
        var patients = (await _patients.GetAllAsync(ct)).ToDictionary(p => p.Id, p => p.Name);
        var doctors = (await _doctors.GetAllAsync(ct)).ToDictionary(d => d.Id, d => d.Name);

        return list.OrderByDescending(a => a.CreatedAtUtc).Select(a => new AdmissionDto
        {
            ObjectId = a.Id,
            Id = a.AdmissionCode,
            PatientId = a.PatientId,
            Patient = patients.GetValueOrDefault(a.PatientId, "Patient"),
            DoctorId = a.DoctorId,
            Doctor = doctors.GetValueOrDefault(a.DoctorId, "Doctor"),
            Condition = a.Condition,
            Ward = a.Ward,
            AdmissionCategory = a.AdmissionCategory,
            Department = a.Department,
            Room = a.Room,
            Bed = a.Bed,
            Admitted = a.AdmittedDate,
            Days = a.Days.ToString(),
            Status = a.Status,
            DischargeDate = a.DischargeDate,
            DischargeNotes = a.DischargeNotes
        }).ToList();
    }
}
