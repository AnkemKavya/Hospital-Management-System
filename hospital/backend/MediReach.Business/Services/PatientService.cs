using MediReach.Business.DTOs;
using MediReach.Business.Interfaces;
using MediReach.Business.Validators;
using MediReach.Data.Interfaces;
using MediReach.Models.Entities;

namespace MediReach.Business.Services;

public class PatientService : IPatientService
{
    private readonly IPatientRepository _patients;
    private readonly IDoctorRepository _doctors;
    private readonly IAppointmentRepository _appointments;
    private readonly IAdmissionRepository _admissions;
    private readonly ILaboratoryRepository _laboratory;
    private readonly IPrescriptionRepository _prescriptions;
    private readonly IInvoiceRepository _invoices;
    private readonly IPaymentRepository _payments;
    private readonly INotificationRepository _notifications;
    private readonly ISettingsRepository _settings;

    public PatientService(
        IPatientRepository patients,
        IDoctorRepository doctors,
        IAppointmentRepository appointments,
        IAdmissionRepository admissions,
        ILaboratoryRepository laboratory,
        IPrescriptionRepository prescriptions,
        IInvoiceRepository invoices,
        IPaymentRepository payments,
        INotificationRepository notifications,
        ISettingsRepository settings)
    {
        _patients = patients;
        _doctors = doctors;
        _appointments = appointments;
        _admissions = admissions;
        _laboratory = laboratory;
        _prescriptions = prescriptions;
        _invoices = invoices;
        _payments = payments;
        _notifications = notifications;
        _settings = settings;
    }

    public async Task<List<PatientDto>> GetAllAsync(AuthUserDto actor, string? query, string? status, CancellationToken ct = default)
    {
        var perms = RolePermissionsProvider.GetPermissions(actor.Role);
        var list = await _patients.SearchAsync(query, status, ct);

        if (actor.Role == "Doctor")
        {
            var myApts = await _appointments.GetByDoctorIdAsync(actor.LinkedEntityId, ct);
            var myAdms = (await _admissions.GetAllAsync(ct)).Where(a => a.DoctorId == actor.LinkedEntityId);
            var allowedPatientIds = new HashSet<string>(myApts.Select(a => a.PatientId).Concat(myAdms.Select(a => a.PatientId)));
            list = list.Where(p => p.AssignedDoctorId == actor.LinkedEntityId || allowedPatientIds.Contains(p.Id)).ToList();
        }
        else if (actor.Role == "Nursing")
        {
            var wardTarget = (actor.AssignedWard ?? "General Ward").ToLowerInvariant();
            var adms = await _admissions.GetAllAsync(ct);
            var wardPatientIds = adms.Where(a =>
            {
                var cat = (a.AdmissionCategory ?? a.Ward ?? "").ToLowerInvariant();
                return wardTarget.Contains("general")
                    ? (cat.Contains("general") || cat.Contains("women") || cat.Contains("men"))
                    : cat.Contains(wardTarget);
            }).Select(a => a.PatientId).ToHashSet();
            list = list.Where(p => wardPatientIds.Contains(p.Id)).ToList();
        }
        else if (actor.Role == "Billing")
        {
            return list.Select(p => new PatientDto
            {
                ObjectId = p.Id,
                Id = p.PatientCode,
                Initials = p.Initials,
                Name = p.Name,
                Email = p.Email,
                Phone = p.Phone,
                Status = p.Status
            }).ToList();
        }
        else if (actor.Role == "Laboratory")
        {
            var labPatientIds = (await _laboratory.GetAllRequestsAsync(ct)).Select(r => r.PatientId).ToHashSet();
            return list.Where(p => labPatientIds.Contains(p.Id)).Select(p => new PatientDto
            {
                ObjectId = p.Id,
                Id = p.PatientCode,
                Initials = p.Initials,
                Name = p.Name,
                Age = p.Age.ToString(),
                Gender = p.Gender,
                Blood = p.BloodGroup,
                Status = p.Status
            }).ToList();
        }
        else if (!perms.Pages.Contains("Patients"))
        {
            throw new ForbiddenException($"{actor.Role} role is not permitted to access patient records.");
        }

        return list.Select(p => MapPatient(p, perms.CanViewMedicalNotes)).ToList();
    }

    public async Task<PatientDto> GetByIdAsync(string idOrCode, AuthUserDto actor, CancellationToken ct = default)
    {
        var patient = await ResolveAndAuthorizePatientAsync(idOrCode, actor, ct);
        var perms = RolePermissionsProvider.GetPermissions(actor.Role);
        return MapPatient(patient, perms.CanViewMedicalNotes);
    }

    public async Task<PatientProfileDto> GetCompleteProfileAsync(string idOrCode, AuthUserDto actor, CancellationToken ct = default)
    {
        var patient = await ResolveAndAuthorizePatientAsync(idOrCode, actor, ct);
        var perms = RolePermissionsProvider.GetPermissions(actor.Role);

        var doctors = (await _doctors.GetAllAsync(ct)).ToDictionary(d => d.Id, d => d.Name);
        var appointments = (await _appointments.GetByPatientIdAsync(patient.Id, ct))
            .OrderByDescending(a => a.CreatedAtUtc)
            .Select(a => new AppointmentDto
            {
                ObjectId = a.Id,
                Id = a.AppointmentCode,
                PatientId = a.PatientId,
                Patient = patient.Name,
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

        var admissions = (await _admissions.GetByPatientIdAsync(patient.Id, ct))
            .OrderByDescending(a => a.CreatedAtUtc)
            .Select(a => new AdmissionDto
            {
                ObjectId = a.Id,
                Id = a.AdmissionCode,
                PatientId = a.PatientId,
                Patient = patient.Name,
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

        var labReqs = await _laboratory.GetRequestsByPatientIdAsync(patient.Id, ct);
        var labReps = (await _laboratory.GetReportsByPatientIdAsync(patient.Id, ct)).ToDictionary(r => r.LaboratoryRequestId, r => r);
        var labDtos = labReqs.OrderByDescending(r => r.CreatedAtUtc).Select(r =>
        {
            labReps.TryGetValue(r.Id, out var rep);
            return new LaboratoryRequestDto
            {
                ObjectId = r.Id,
                Id = r.RequestCode,
                PatientId = r.PatientId,
                Patient = patient.Name,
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

        var prescriptions = perms.CanViewMedicalNotes
            ? (await _prescriptions.GetByPatientIdAsync(patient.Id, ct)).Select(rx => new PrescriptionDto
            {
                ObjectId = rx.Id,
                Id = rx.PrescriptionCode,
                PatientId = rx.PatientId,
                Patient = patient.Name,
                DoctorId = rx.DoctorId,
                Doctor = doctors.GetValueOrDefault(rx.DoctorId, "Doctor"),
                Medicine = rx.MedicineName,
                Dosage = rx.Dosage,
                Duration = rx.Duration,
                Date = rx.PrescribedDate
            }).ToList()
            : new List<PrescriptionDto>();

        var invoices = perms.CanAccessBilling
            ? (await _invoices.GetByPatientIdAsync(patient.Id, ct)).Select(inv => new InvoiceDto
            {
                ObjectId = inv.Id,
                Invoice = inv.InvoiceCode,
                PatientId = inv.PatientId,
                Patient = patient.Name,
                Date = inv.InvoiceDate,
                DueDate = inv.DueDate,
                Service = inv.Service,
                ConsultationCharge = inv.ConsultationCharge,
                RoomCharge = inv.RoomCharge,
                MedicineCharge = inv.MedicineCharge,
                LabCharge = inv.LabCharge,
                OtherCharge = inv.OtherCharge,
                TaxPercent = inv.TaxPercent,
                TaxAmount = inv.TaxAmount,
                Discount = inv.Discount,
                Total = inv.TotalAmount,
                Insurance = inv.PaidAmount,
                Balance = inv.BalanceAmount,
                Currency = inv.Currency,
                Status = inv.Status
            }).ToList()
            : new List<InvoiceDto>();

        var payments = perms.CanAccessBilling
            ? (await _payments.GetByPatientIdAsync(patient.Id, ct)).Select(p => new PaymentDto
            {
                ObjectId = p.Id,
                Id = p.PaymentCode,
                InvoiceId = p.InvoiceId,
                Invoice = p.InvoiceCode,
                PatientId = p.PatientId,
                Patient = patient.Name,
                Amount = p.Amount,
                Currency = p.Currency,
                PaymentMethod = p.PaymentMethod,
                ReferenceNumber = p.ReferenceNumber,
                Notes = p.Notes,
                PaidAtUtc = p.PaidAtUtc
            }).ToList()
            : new List<PaymentDto>();

        return new PatientProfileDto
        {
            Patient = MapPatient(patient, perms.CanViewMedicalNotes),
            Appointments = appointments,
            Admissions = admissions,
            LaboratoryReports = labDtos,
            Prescriptions = prescriptions,
            Invoices = invoices,
            Payments = payments,
            MedicalHistory = perms.CanViewMedicalNotes ? patient.MedicalHistory : new List<MedicalHistoryEntry>(),
            Vitals = perms.CanViewMedicalNotes ? patient.Vitals : new List<VitalRecord>(),
            Documents = patient.Documents
        };
    }

    public async Task<PatientDto> CreateAsync(PatientUpsertDto dto, AuthUserDto actor, CancellationToken ct = default)
    {
        var perms = RolePermissionsProvider.GetPermissions(actor.Role);
        if (!perms.CanManagePatients)
            throw new ForbiddenException("Only authorized Administrators or Receptionists can register patients.");

        InputValidator.ValidateRequired(dto.Name, "Patient Name");
        InputValidator.ValidateRequired(dto.Condition, "Medical Condition");
        if (dto.Age < 0 || dto.Age > 120) throw new ValidationException("Age must be between 0 and 120.");

        var all = await _patients.GetAllAsync(ct);
        var code = !string.IsNullOrWhiteSpace(dto.Id) ? dto.Id.Trim() : InputValidator.NextCode(all, p => p.PatientCode, "P-", 1, 3);

        var doc = !string.IsNullOrWhiteSpace(dto.AssignedDoctorId)
            ? await _doctors.GetByCodeOrIdAsync(dto.AssignedDoctorId, ct)
            : (!string.IsNullOrWhiteSpace(dto.Doctor) ? await _doctors.GetByNameAsync(dto.Doctor, ct) : null);

        var settings = await _settings.GetOrCreateAsync(ct);
        var admittedDisplay = InputValidator.FormatDisplayDate(dto.Admitted ?? "2026-09-11", settings.DateFormat);

        var patient = new Patient
        {
            PatientCode = code,
            Initials = InputValidator.GetInitials(dto.Name),
            Name = dto.Name.Trim(),
            Email = (dto.Email ?? "").Trim(),
            Phone = (dto.Phone ?? "").Trim(),
            Address = (dto.Address ?? "").Trim(),
            Age = dto.Age,
            Gender = string.IsNullOrWhiteSpace(dto.Gender) ? "Female" : dto.Gender.Trim(),
            BloodGroup = string.IsNullOrWhiteSpace(dto.Blood) ? "O+" : dto.Blood.Trim(),
            Condition = dto.Condition.Trim(),
            AssignedDoctorId = doc?.Id,
            AssignedDoctorName = doc?.Name ?? (dto.Doctor ?? "").Trim(),
            AdmittedDate = admittedDisplay,
            Status = string.IsNullOrWhiteSpace(dto.Status) ? "Active" : dto.Status.Trim(),
            IsActive = true
        };

        await _patients.CreateAsync(patient, ct);

        await _notifications.CreateAsync(new Notification
        {
            Title = "New Patient Registered",
            Description = $"{patient.Name} ({patient.Condition}) registered under {patient.AssignedDoctorName}",
            Page = "Patients",
            Severity = patient.Status == "Critical" ? "danger" : "info",
            TargetRoles = new() { "Administrator", "Manager", "Receptionist", "Doctor" }
        }, ct);

        return MapPatient(patient, true);
    }

    public async Task<PatientDto> UpdateAsync(string idOrCode, PatientUpsertDto dto, AuthUserDto actor, CancellationToken ct = default)
    {
        var perms = RolePermissionsProvider.GetPermissions(actor.Role);
        if (!perms.CanManagePatients)
            throw new ForbiddenException("You do not have permission to update patient records.");

        var existing = await _patients.GetByCodeOrIdAsync(idOrCode, ct) ?? throw new NotFoundException("Patient record not found.");

        if (!string.IsNullOrWhiteSpace(dto.Name))
        {
            existing.Name = dto.Name.Trim();
            existing.Initials = InputValidator.GetInitials(existing.Name);
        }
        if (dto.Age > 0 && dto.Age <= 120) existing.Age = dto.Age;
        if (!string.IsNullOrWhiteSpace(dto.Gender)) existing.Gender = dto.Gender.Trim();
        if (!string.IsNullOrWhiteSpace(dto.Blood)) existing.BloodGroup = dto.Blood.Trim();
        if (dto.Email != null) existing.Email = dto.Email.Trim();
        if (dto.Phone != null) existing.Phone = dto.Phone.Trim();
        if (dto.Address != null) existing.Address = dto.Address.Trim();
        if (!string.IsNullOrWhiteSpace(dto.Condition)) existing.Condition = dto.Condition.Trim();
        if (!string.IsNullOrWhiteSpace(dto.Status)) existing.Status = dto.Status.Trim();
        if (!string.IsNullOrWhiteSpace(dto.Admitted))
        {
            var settings = await _settings.GetOrCreateAsync(ct);
            existing.AdmittedDate = InputValidator.FormatDisplayDate(dto.Admitted, settings.DateFormat);
        }

        if (!string.IsNullOrWhiteSpace(dto.AssignedDoctorId) || !string.IsNullOrWhiteSpace(dto.Doctor))
        {
            var doc = !string.IsNullOrWhiteSpace(dto.AssignedDoctorId)
                ? await _doctors.GetByCodeOrIdAsync(dto.AssignedDoctorId, ct)
                : await _doctors.GetByNameAsync(dto.Doctor!, ct);
            if (doc != null)
            {
                existing.AssignedDoctorId = doc.Id;
                existing.AssignedDoctorName = doc.Name;
            }
        }

        existing.UpdatedAtUtc = DateTime.UtcNow;
        await _patients.ReplaceAsync(existing.Id, existing, ct);
        return MapPatient(existing, perms.CanViewMedicalNotes);
    }

    public async Task DeleteOrDeactivateAsync(string idOrCode, AuthUserDto actor, CancellationToken ct = default)
    {
        var perms = RolePermissionsProvider.GetPermissions(actor.Role);
        if (!perms.CanDeletePatients)
            throw new ForbiddenException("Only Administrators can delete or deactivate patients.");

        var existing = await _patients.GetByCodeOrIdAsync(idOrCode, ct) ?? throw new NotFoundException("Patient not found.");
        existing.IsActive = false;
        existing.Status = "Inactive";
        existing.UpdatedAtUtc = DateTime.UtcNow;
        await _patients.ReplaceAsync(existing.Id, existing, ct);
    }

    public async Task<MedicalHistoryEntry> AddMedicalHistoryAsync(string patientIdOrCode, MedicalHistoryCreateDto dto, AuthUserDto actor, CancellationToken ct = default)
    {
        var perms = RolePermissionsProvider.GetPermissions(actor.Role);
        if (!perms.CanEditMedicalNotes)
            throw new ForbiddenException("Only authorized doctors or administrators can add medical history notes.");

        InputValidator.ValidateRequired(dto.Diagnosis, "Diagnosis");
        var patient = await ResolveAndAuthorizePatientAsync(patientIdOrCode, actor, ct);
        var entry = new MedicalHistoryEntry
        {
            Id = InputValidator.NextCode(patient.MedicalHistory, h => h.Id, "MH-", 101, 3),
            Date = string.IsNullOrWhiteSpace(dto.Date) ? DateTime.UtcNow.ToString("MMM d, yyyy") : dto.Date.Trim(),
            DoctorId = actor.LinkedType == "doctor" ? actor.LinkedEntityId : patient.AssignedDoctorId,
            DoctorName = actor.Role == "Doctor" ? actor.Name : patient.AssignedDoctorName,
            Diagnosis = dto.Diagnosis.Trim(),
            Notes = (dto.Notes ?? "").Trim()
        };
        patient.MedicalHistory.Insert(0, entry);
        patient.UpdatedAtUtc = DateTime.UtcNow;
        await _patients.ReplaceAsync(patient.Id, patient, ct);
        return entry;
    }

    public async Task<VitalRecord> AddVitalRecordAsync(string patientIdOrCode, VitalCreateDto dto, AuthUserDto actor, CancellationToken ct = default)
    {
        if (actor.Role != "Administrator" && actor.Role != "Manager" && actor.Role != "Doctor" && actor.Role != "Nursing")
            throw new ForbiddenException("Only clinical staff can record patient vitals.");

        var patient = await ResolveAndAuthorizePatientAsync(patientIdOrCode, actor, ct);
        var vital = new VitalRecord
        {
            Id = InputValidator.NextCode(patient.Vitals, v => v.Id, "VIT-", 101, 3),
            RecordedAt = string.IsNullOrWhiteSpace(dto.RecordedAt) ? DateTime.UtcNow.ToString("MMM d, yyyy hh:mm tt") : dto.RecordedAt.Trim(),
            BloodPressure = (dto.BloodPressure ?? "").Trim(),
            HeartRate = (dto.HeartRate ?? "").Trim(),
            Temperature = (dto.Temperature ?? "").Trim(),
            SpO2 = (dto.SpO2 ?? "").Trim()
        };
        patient.Vitals.Insert(0, vital);
        patient.UpdatedAtUtc = DateTime.UtcNow;
        await _patients.ReplaceAsync(patient.Id, patient, ct);
        return vital;
    }

    public async Task<PatientDocumentRecord> AddDocumentAsync(string patientIdOrCode, PatientDocumentCreateDto dto, AuthUserDto actor, CancellationToken ct = default)
    {
        InputValidator.ValidateRequired(dto.Name, "Document Name");
        var patient = await ResolveAndAuthorizePatientAsync(patientIdOrCode, actor, ct);
        var docRecord = new PatientDocumentRecord
        {
            Id = InputValidator.NextCode(patient.Documents, d => d.Id, "DOCU-", 101, 3),
            Name = dto.Name.Trim(),
            Category = string.IsNullOrWhiteSpace(dto.Category) ? "Medical Report" : dto.Category.Trim(),
            UploadedAt = string.IsNullOrWhiteSpace(dto.UploadedAt) ? DateTime.UtcNow.ToString("MMM d, yyyy") : dto.UploadedAt.Trim(),
            Size = string.IsNullOrWhiteSpace(dto.Size) ? "120 KB" : dto.Size.Trim()
        };
        patient.Documents.Insert(0, docRecord);
        patient.UpdatedAtUtc = DateTime.UtcNow;
        await _patients.ReplaceAsync(patient.Id, patient, ct);
        return docRecord;
    }

    public async Task<List<PrescriptionDto>> GetPrescriptionsAsync(AuthUserDto actor, CancellationToken ct = default)
    {
        var perms = RolePermissionsProvider.GetPermissions(actor.Role);
        if (!perms.CanViewMedicalNotes)
            throw new ForbiddenException("Access to prescriptions is restricted.");

        var patients = (await _patients.GetAllAsync(ct)).ToDictionary(p => p.Id, p => p);
        var doctors = (await _doctors.GetAllAsync(ct)).ToDictionary(d => d.Id, d => d.Name);
        var list = await _prescriptions.GetAllAsync(ct);

        if (actor.Role == "Doctor")
        {
            var myPatientIds = (await GetAllAsync(actor, null, null, ct)).Select(p => p.ObjectId).ToHashSet();
            list = list.Where(rx => rx.DoctorId == actor.LinkedEntityId || myPatientIds.Contains(rx.PatientId)).ToList();
        }
        else if (actor.Role == "Nursing")
        {
            var wardPatientIds = (await GetAllAsync(actor, null, null, ct)).Select(p => p.ObjectId).ToHashSet();
            list = list.Where(rx => wardPatientIds.Contains(rx.PatientId)).ToList();
        }

        return list.Select(rx => new PrescriptionDto
        {
            ObjectId = rx.Id,
            Id = rx.PrescriptionCode,
            PatientId = rx.PatientId,
            Patient = patients.TryGetValue(rx.PatientId, out var p) ? p.Name : "Patient",
            DoctorId = rx.DoctorId,
            Doctor = doctors.GetValueOrDefault(rx.DoctorId, "Doctor"),
            Medicine = rx.MedicineName,
            Dosage = rx.Dosage,
            Duration = rx.Duration,
            Date = rx.PrescribedDate
        }).ToList();
    }

    public async Task<PrescriptionDto> AddPrescriptionAsync(PrescriptionCreateDto dto, AuthUserDto actor, CancellationToken ct = default)
    {
        var perms = RolePermissionsProvider.GetPermissions(actor.Role);
        if (!perms.CanPrescribe)
            throw new ForbiddenException("Only authorized Doctors or Administrators can prescribe medicines.");

        InputValidator.ValidateRequired(dto.Medicine, "Medicine");
        InputValidator.ValidateRequired(dto.Dosage, "Dosage");

        var patient = await _patients.GetByCodeOrIdAsync(dto.PatientIdOrName, ct)
                      ?? await _patients.GetByNameAsync(dto.PatientIdOrName, ct)
                      ?? throw new NotFoundException("Patient not found.");

        if (actor.Role == "Doctor")
        {
            await ResolveAndAuthorizePatientAsync(patient.Id, actor, ct);
        }

        var doc = actor.Role == "Doctor"
            ? await _doctors.GetByCodeOrIdAsync(actor.LinkedEntityId, ct)
            : (!string.IsNullOrWhiteSpace(dto.DoctorIdOrName)
                ? (await _doctors.GetByCodeOrIdAsync(dto.DoctorIdOrName, ct) ?? await _doctors.GetByNameAsync(dto.DoctorIdOrName, ct))
                : await _doctors.GetByCodeOrIdAsync(patient.AssignedDoctorId ?? "", ct));

        var all = await _prescriptions.GetAllAsync(ct);
        var rx = new Prescription
        {
            PrescriptionCode = InputValidator.NextCode(all, x => x.PrescriptionCode, "RX-", 101, 3),
            PatientId = patient.Id,
            DoctorId = doc?.Id ?? (patient.AssignedDoctorId ?? ""),
            MedicineName = dto.Medicine.Trim(),
            Dosage = dto.Dosage.Trim(),
            Duration = string.IsNullOrWhiteSpace(dto.Duration) ? "7 days" : dto.Duration.Trim(),
            PrescribedDate = string.IsNullOrWhiteSpace(dto.Date) ? DateTime.UtcNow.ToString("MMM d, yyyy") : dto.Date.Trim()
        };
        await _prescriptions.CreateAsync(rx, ct);

        return new PrescriptionDto
        {
            ObjectId = rx.Id,
            Id = rx.PrescriptionCode,
            PatientId = rx.PatientId,
            Patient = patient.Name,
            DoctorId = rx.DoctorId,
            Doctor = doc?.Name ?? actor.Name,
            Medicine = rx.MedicineName,
            Dosage = rx.Dosage,
            Duration = rx.Duration,
            Date = rx.PrescribedDate
        };
    }

    private async Task<Patient> ResolveAndAuthorizePatientAsync(string idOrCode, AuthUserDto actor, CancellationToken ct)
    {
        var perms = RolePermissionsProvider.GetPermissions(actor.Role);
        if (!perms.Pages.Contains("Patients"))
            throw new ForbiddenException($"{actor.Role} role cannot access full patient records.");

        var patient = await _patients.GetByCodeOrIdAsync(idOrCode, ct)
                      ?? await _patients.GetByNameAsync(idOrCode, ct)
                      ?? throw new NotFoundException("Patient record not found.");

        if (actor.Role == "Doctor")
        {
            var myApts = await _appointments.GetByDoctorIdAsync(actor.LinkedEntityId, ct);
            var myAdms = (await _admissions.GetAllAsync(ct)).Where(a => a.DoctorId == actor.LinkedEntityId);
            var hasRelationship = patient.AssignedDoctorId == actor.LinkedEntityId
                                  || myApts.Any(a => a.PatientId == patient.Id)
                                  || myAdms.Any(a => a.PatientId == patient.Id);
            if (!hasRelationship)
                throw new ForbiddenException("Doctors can only access patients assigned to them.");
        }
        else if (actor.Role == "Nursing")
        {
            var wardTarget = (actor.AssignedWard ?? "General Ward").ToLowerInvariant();
            var adms = await _admissions.GetByPatientIdAsync(patient.Id, ct);
            var inWard = adms.Any(a =>
            {
                var cat = (a.AdmissionCategory ?? a.Ward ?? "").ToLowerInvariant();
                return wardTarget.Contains("general")
                    ? (cat.Contains("general") || cat.Contains("women") || cat.Contains("men"))
                    : cat.Contains(wardTarget);
            });
            if (!inWard)
                throw new ForbiddenException("Nursing staff can only access patients admitted to their assigned ward.");
        }

        return patient;
    }

    private static PatientDto MapPatient(Patient p, bool includeMedicalNotes) => new()
    {
        ObjectId = p.Id,
        Id = p.PatientCode,
        Initials = p.Initials,
        Name = p.Name,
        Email = p.Email,
        Phone = p.Phone,
        Address = p.Address,
        Age = p.Age.ToString(),
        Gender = p.Gender,
        Blood = p.BloodGroup,
        Condition = p.Condition,
        AssignedDoctorId = p.AssignedDoctorId,
        Doctor = p.AssignedDoctorName,
        Admitted = p.AdmittedDate,
        Status = p.Status,
        MedicalHistory = includeMedicalNotes ? p.MedicalHistory : null,
        Vitals = includeMedicalNotes ? p.Vitals : null,
        Documents = p.Documents
    };
}
