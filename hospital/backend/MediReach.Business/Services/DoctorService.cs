using MediReach.Business.DTOs;
using MediReach.Business.Interfaces;
using MediReach.Business.Validators;
using MediReach.Data.Interfaces;
using MediReach.Models.Constants;
using MediReach.Models.Entities;

namespace MediReach.Business.Services;

public class DoctorService : IDoctorService
{
    private readonly IDoctorRepository _doctors;
    private readonly IDepartmentRepository _departments;
    private readonly IDoctorScheduleRepository _schedules;
    private readonly IDoctorLeaveRepository _leaves;
    private readonly IAppointmentRepository _appointments;
    private readonly IPatientRepository _patients;
    private readonly IUserRepository _users;
    private readonly PasswordHasherService _hasher;

    public DoctorService(
        IDoctorRepository doctors,
        IDepartmentRepository departments,
        IDoctorScheduleRepository schedules,
        IDoctorLeaveRepository leaves,
        IAppointmentRepository appointments,
        IPatientRepository patients,
        IUserRepository users,
        PasswordHasherService hasher)
    {
        _doctors = doctors;
        _departments = departments;
        _schedules = schedules;
        _leaves = leaves;
        _appointments = appointments;
        _patients = patients;
        _users = users;
        _hasher = hasher;
    }

    public async Task<List<DoctorDto>> GetAllAsync(string? department, CancellationToken ct = default)
    {
        var list = string.IsNullOrWhiteSpace(department) || department == "All"
            ? await _doctors.FindAsync(d => d.IsActive, ct)
            : await _doctors.GetByDepartmentAsync(department, ct);
        return list.OrderBy(d => d.DoctorCode).Select(MapDoctor).ToList();
    }

    public async Task<DoctorDto> GetByIdAsync(string idOrCode, CancellationToken ct = default)
    {
        var doc = await _doctors.GetByCodeOrIdAsync(idOrCode, ct)
                  ?? await _doctors.GetByNameAsync(idOrCode, ct)
                  ?? throw new NotFoundException("Doctor not found.");
        return MapDoctor(doc);
    }

    public async Task<DoctorAvailabilityResponseDto> GetAvailabilityAsync(string doctorIdOrName, string? date, CancellationToken ct = default)
    {
        var doc = await _doctors.GetByCodeOrIdAsync(doctorIdOrName, ct)
                  ?? await _doctors.GetByNameAsync(doctorIdOrName, ct)
                  ?? throw new NotFoundException("Doctor not found.");

        var isoDate = InputValidator.NormalizeIsoDate(date, "2026-09-12");
        var parsedDate = InputValidator.TryParseDate(isoDate);

        var schedule = await _schedules.GetByDoctorIdAsync(doc.Id, ct);
        var leaves = await _leaves.GetByDoctorIdAsync(doc.Id, ct);

        var isLeaveRecordActive = parsedDate.HasValue && leaves.Any(l =>
        {
            var s = InputValidator.TryParseDate(l.StartDate);
            var e = InputValidator.TryParseDate(l.EndDate);
            return s.HasValue && e.HasValue && parsedDate.Value >= s.Value && parsedDate.Value <= e.Value;
        });

        var isOnLeave = doc.Status == "On Leave" || doc.LeaveStatus == "On Leave" || isLeaveRecordActive;
        var isUnavailable = doc.Status == "Unavailable" || doc.Status == "In Surgery";

        var weekday = parsedDate?.DayOfWeek.ToString()[..3] ?? "Mon";
        var workingDaysSet = schedule != null && schedule.WorkingDays.Count > 0
            ? new HashSet<string>(schedule.WorkingDays, StringComparer.OrdinalIgnoreCase)
            : InputValidator.ParseWorkingDayRange(doc.WorkingDays);
        var isWorkingDay = !parsedDate.HasValue || workingDaysSet.Contains(weekday);

        var slots = schedule != null && schedule.TimeSlots.Count > 0
            ? schedule.TimeSlots
            : HospitalConstants.DefaultTimeSlots.ToList();

        var activeApts = (await _appointments.GetByDoctorIdAsync(doc.Id, ct))
            .Where(a => a.Status != "Cancelled" && InputValidator.NormalizeIsoDate(a.AppointmentDate, "") == isoDate)
            .ToList();
        var patientIds = activeApts.Select(a => a.PatientId).Distinct().ToHashSet();
        var patients = (await _patients.GetAllAsync(ct)).Where(p => patientIds.Contains(p.Id)).ToDictionary(p => p.Id, p => p.Name);

        var bookedBySlot = activeApts.GroupBy(a => a.TimeSlot).ToDictionary(g => g.Key, g => g.First());

        var slotDetails = slots.Select(slotTime =>
        {
            bookedBySlot.TryGetValue(slotTime, out var apt);
            var status = isOnLeave
                ? "On Leave"
                : (isUnavailable || !isWorkingDay)
                    ? "Unavailable"
                    : apt != null
                        ? "Booked"
                        : "Available";

            return new SlotDetailDto
            {
                Time = slotTime,
                Status = status,
                Appointment = apt == null ? null : new AppointmentDto
                {
                    ObjectId = apt.Id,
                    Id = apt.AppointmentCode,
                    PatientId = apt.PatientId,
                    Patient = patients.GetValueOrDefault(apt.PatientId, "Patient"),
                    DoctorId = doc.Id,
                    Doctor = doc.Name,
                    DepartmentId = apt.DepartmentId,
                    Department = apt.DepartmentName,
                    Date = InputValidator.FormatDisplayDate(apt.AppointmentDate),
                    IsoDate = apt.AppointmentDate,
                    Time = apt.TimeSlot,
                    Type = apt.Type,
                    Reason = apt.Reason,
                    Status = apt.Status
                }
            };
        }).ToList();

        return new DoctorAvailabilityResponseDto
        {
            Doctor = MapDoctor(doc),
            Date = isoDate,
            IsOnLeave = isOnLeave,
            IsUnavailable = isUnavailable,
            IsWorkingDay = isWorkingDay,
            BookedSlots = slotDetails.Where(s => s.Status == "Booked").Select(s => s.Time).ToList(),
            AvailableSlots = slotDetails.Where(s => s.Status == "Available").Select(s => s.Time).ToList(),
            SlotDetails = slotDetails
        };
    }

    public async Task<List<AppointmentDto>> GetDoctorAppointmentsAsync(string idOrCode, AuthUserDto actor, CancellationToken ct = default)
    {
        var doc = await _doctors.GetByCodeOrIdAsync(idOrCode, ct) ?? throw new NotFoundException("Doctor not found.");
        if (actor.Role == "Doctor" && actor.LinkedEntityId != doc.Id)
            throw new ForbiddenException("Doctors can only view their own appointments.");

        var patients = (await _patients.GetAllAsync(ct)).ToDictionary(p => p.Id, p => p.Name);
        var apts = await _appointments.GetByDoctorIdAsync(doc.Id, ct);
        return apts.OrderByDescending(a => a.CreatedAtUtc).Select(a => new AppointmentDto
        {
            ObjectId = a.Id,
            Id = a.AppointmentCode,
            PatientId = a.PatientId,
            Patient = patients.GetValueOrDefault(a.PatientId, "Patient"),
            DoctorId = doc.Id,
            Doctor = doc.Name,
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

    public async Task<DoctorDto> CreateAsync(DoctorUpsertDto dto, AuthUserDto actor, CancellationToken ct = default)
    {
        if (!RolePermissionsProvider.GetPermissions(actor.Role).CanManageDoctors)
            throw new ForbiddenException("Only Administrators or Managers can add doctors.");

        InputValidator.ValidateRequired(dto.Name, "Doctor Name");
        InputValidator.ValidateRequired(dto.Specialty, "Specialization");

        var docName = dto.Name.Trim().StartsWith("Dr.", StringComparison.OrdinalIgnoreCase)
            ? dto.Name.Trim()
            : $"Dr. {dto.Name.Trim()}";

        var all = await _doctors.GetAllAsync(ct);
        var code = !string.IsNullOrWhiteSpace(dto.Id) ? dto.Id.Trim() : InputValidator.NextCode(all, d => d.DoctorCode, "DOC-", 1, 3);
        var deptName = string.IsNullOrWhiteSpace(dto.Department) ? dto.Specialty.Trim() : dto.Department.Trim();
        var dept = await _departments.GetByNameAsync(deptName, ct);
        var email = !string.IsNullOrWhiteSpace(dto.Email) ? dto.Email.Trim() : $"{code.ToLowerInvariant()}@medixhospital.in";
        InputValidator.ValidateEmail(email);

        if (await _users.GetByEmailAsync(email, ct) != null)
            throw new ConflictException($"Email {email} is already registered to another account.");

        var doc = new Doctor
        {
            DoctorCode = code,
            Initials = InputValidator.GetInitials(docName),
            Name = docName,
            Specialty = dto.Specialty.Trim(),
            DepartmentId = dept?.Id,
            DepartmentName = deptName,
            Status = dto.Status,
            WorkingDays = dto.Days,
            WorkingHours = dto.WorkingHours,
            LeaveStatus = dto.Status == "On Leave" ? "On Leave" : dto.LeaveStatus,
            LeaveNote = (dto.LeaveNote ?? "").Trim(),
            Phone = (dto.Phone ?? "").Trim(),
            Email = email,
            Room = string.IsNullOrWhiteSpace(dto.Room) ? "OPD-207" : dto.Room.Trim(),
            Experience = string.IsNullOrWhiteSpace(dto.Experience) ? "5 yrs" : dto.Experience.Trim(),
            LoginStatus = string.IsNullOrWhiteSpace(dto.LoginStatus) ? "Active" : dto.LoginStatus.Trim(),
            IsActive = true
        };
        await _doctors.CreateAsync(doc, ct);

        await _schedules.CreateAsync(new DoctorSchedule
        {
            DoctorId = doc.Id,
            WorkingDaysLabel = doc.WorkingDays,
            WorkingDays = InputValidator.ParseWorkingDayRange(doc.WorkingDays).ToList(),
            WorkingHours = doc.WorkingHours,
            SlotDurationMinutes = 30,
            TimeSlots = HospitalConstants.DefaultTimeSlots.ToList()
        }, ct);

        var passwordPlain = string.IsNullOrWhiteSpace(dto.InitialPassword) ? "Medix@2026" : dto.InitialPassword;
        if (passwordPlain.Length < 8)
            throw new ValidationException("Initial password must be at least 8 characters.");

        await _users.CreateAsync(new User
        {
            AccountCode = $"ACC-{code}",
            Name = doc.Name,
            Email = email,
            PasswordHash = _hasher.Hash(passwordPlain),
            Role = "Doctor",
            Department = doc.DepartmentName,
            Designation = doc.Specialty,
            LinkedType = "doctor",
            LinkedEntityId = doc.Id,
            LinkedCode = doc.DoctorCode,
            Status = doc.LoginStatus
        }, ct);

        return MapDoctor(doc);
    }

    public async Task<DoctorDto> UpdateAsync(string idOrCode, DoctorUpsertDto dto, AuthUserDto actor, CancellationToken ct = default)
    {
        if (!RolePermissionsProvider.GetPermissions(actor.Role).CanManageDoctors)
            throw new ForbiddenException("Only Administrators or Managers can update doctors.");

        var doc = await _doctors.GetByCodeOrIdAsync(idOrCode, ct) ?? throw new NotFoundException("Doctor not found.");

        if (!string.IsNullOrWhiteSpace(dto.Name))
        {
            doc.Name = dto.Name.Trim().StartsWith("Dr.", StringComparison.OrdinalIgnoreCase)
                ? dto.Name.Trim()
                : $"Dr. {dto.Name.Trim()}";
            doc.Initials = InputValidator.GetInitials(doc.Name);
        }
        if (!string.IsNullOrWhiteSpace(dto.Specialty)) doc.Specialty = dto.Specialty.Trim();
        if (!string.IsNullOrWhiteSpace(dto.Department))
        {
            doc.DepartmentName = dto.Department.Trim();
            doc.DepartmentId = (await _departments.GetByNameAsync(doc.DepartmentName, ct))?.Id;
        }
        if (!string.IsNullOrWhiteSpace(dto.Status)) doc.Status = dto.Status.Trim();
        if (!string.IsNullOrWhiteSpace(dto.Days)) doc.WorkingDays = dto.Days.Trim();
        if (!string.IsNullOrWhiteSpace(dto.WorkingHours)) doc.WorkingHours = dto.WorkingHours.Trim();
        if (!string.IsNullOrWhiteSpace(dto.LeaveStatus))
            doc.LeaveStatus = doc.Status == "On Leave" ? "On Leave" : dto.LeaveStatus.Trim();
        if (dto.LeaveNote != null) doc.LeaveNote = dto.LeaveNote.Trim();
        if (dto.Phone != null) doc.Phone = dto.Phone.Trim();
        if (!string.IsNullOrWhiteSpace(dto.Email)) doc.Email = dto.Email.Trim();
        if (dto.Room != null) doc.Room = dto.Room.Trim();
        if (!string.IsNullOrWhiteSpace(dto.LoginStatus)) doc.LoginStatus = dto.LoginStatus.Trim();

        await _doctors.ReplaceAsync(doc.Id, doc, ct);

        var sched = await _schedules.GetByDoctorIdAsync(doc.Id, ct);
        if (sched != null)
        {
            sched.WorkingDaysLabel = doc.WorkingDays;
            sched.WorkingDays = InputValidator.ParseWorkingDayRange(doc.WorkingDays).ToList();
            sched.WorkingHours = doc.WorkingHours;
            await _schedules.ReplaceAsync(sched.Id, sched, ct);
        }

        var user = await _users.GetByLinkedEntityIdAsync(doc.Id, ct);
        if (user != null)
        {
            user.Name = doc.Name;
            user.Email = doc.Email;
            user.Department = doc.DepartmentName;
            user.Designation = doc.Specialty;
            user.Status = doc.LoginStatus;
            user.UpdatedAtUtc = DateTime.UtcNow;
            await _users.ReplaceAsync(user.Id, user, ct);
        }

        return MapDoctor(doc);
    }

    public async Task<DoctorDto> UpdateWorkingHoursAsync(string idOrCode, DoctorWorkingHoursUpdateDto dto, AuthUserDto actor, CancellationToken ct = default)
    {
        if (!RolePermissionsProvider.GetPermissions(actor.Role).CanManageDoctors)
            throw new ForbiddenException("Only Administrators or Managers can update doctor working hours.");

        var doc = await _doctors.GetByCodeOrIdAsync(idOrCode, ct) ?? throw new NotFoundException("Doctor not found.");
        doc.WorkingDays = dto.Days.Trim();
        doc.WorkingHours = dto.WorkingHours.Trim();
        await _doctors.ReplaceAsync(doc.Id, doc, ct);

        var sched = await _schedules.GetByDoctorIdAsync(doc.Id, ct);
        if (sched != null)
        {
            sched.WorkingDaysLabel = doc.WorkingDays;
            sched.WorkingDays = InputValidator.ParseWorkingDayRange(doc.WorkingDays).ToList();
            sched.WorkingHours = doc.WorkingHours;
            if (dto.TimeSlots is { Count: > 0 }) sched.TimeSlots = dto.TimeSlots;
            await _schedules.ReplaceAsync(sched.Id, sched, ct);
        }

        return MapDoctor(doc);
    }

    public async Task<DoctorLeave> AddLeaveAsync(string idOrCode, DoctorLeaveCreateDto dto, AuthUserDto actor, CancellationToken ct = default)
    {
        if (!RolePermissionsProvider.GetPermissions(actor.Role).CanManageDoctors)
            throw new ForbiddenException("Only Administrators or Managers can manage doctor leaves.");

        var doc = await _doctors.GetByCodeOrIdAsync(idOrCode, ct) ?? throw new NotFoundException("Doctor not found.");
        var start = InputValidator.NormalizeIsoDate(dto.StartDate, "");
        var end = InputValidator.NormalizeIsoDate(dto.EndDate, "");
        if (string.IsNullOrEmpty(start) || string.IsNullOrEmpty(end))
            throw new ValidationException("Valid StartDate and EndDate are required for doctor leave.");

        var leave = new DoctorLeave
        {
            DoctorId = doc.Id,
            StartDate = start,
            EndDate = end,
            Reason = string.IsNullOrWhiteSpace(dto.Reason) ? "Scheduled Leave" : dto.Reason.Trim(),
            Status = "Active"
        };
        await _leaves.CreateAsync(leave, ct);

        doc.Status = "On Leave";
        doc.LeaveStatus = "On Leave";
        doc.LeaveNote = leave.Reason;
        await _doctors.ReplaceAsync(doc.Id, doc, ct);

        return leave;
    }

    public async Task DeleteOrDeactivateAsync(string idOrCode, AuthUserDto actor, CancellationToken ct = default)
    {
        if (!RolePermissionsProvider.GetPermissions(actor.Role).CanManageDoctors)
            throw new ForbiddenException("Only Administrators or Managers can remove doctors.");

        var doc = await _doctors.GetByCodeOrIdAsync(idOrCode, ct) ?? throw new NotFoundException("Doctor not found.");
        doc.IsActive = false;
        doc.LoginStatus = "Inactive";
        await _doctors.ReplaceAsync(doc.Id, doc, ct);
        await _users.UpdateStatusByLinkedIdAsync(doc.Id, "Inactive", ct);
    }

    private static DoctorDto MapDoctor(Doctor d) => new()
    {
        ObjectId = d.Id,
        Id = d.DoctorCode,
        Initials = d.Initials,
        Name = d.Name,
        Specialty = d.Specialty,
        Department = d.DepartmentName,
        DepartmentId = d.DepartmentId,
        Status = d.Status,
        Days = d.WorkingDays,
        WorkingHours = d.WorkingHours,
        LeaveStatus = d.LeaveStatus,
        LeaveNote = d.LeaveNote,
        Phone = d.Phone,
        Email = d.Email,
        Room = d.Room,
        Experience = d.Experience,
        LoginStatus = d.LoginStatus
    };
}
