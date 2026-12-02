using System.IdentityModel.Tokens.Jwt;
using System.Linq.Expressions;
using System.Security.Claims;
using MediReach.Business.DTOs;
using MediReach.Business.Interfaces;
using MediReach.Business.Services;
using MediReach.Business.Validators;
using MediReach.Data.Interfaces;
using MediReach.Models.Entities;
using MongoDB.Driver;
using Xunit;

namespace MediReach.Tests;

public class HospitalBusinessTests
{
    [Fact]
    public void PasswordHasher_HashesAndVerifiesWithPbkdf2()
    {
        var hasher = new PasswordHasherService();
        var hash = hasher.Hash("Medix@2026");

        Assert.StartsWith("PBKDF2$", hash);
        Assert.NotEqual("Medix@2026", hash);
        Assert.True(hasher.Verify("Medix@2026", hash));
        Assert.False(hasher.Verify("WrongPass", hash));
    }

    [Fact]
    public void JwtTokenService_GeneratesValidClaimsForRole()
    {
        var jwt = new JwtTokenService(new JwtOptions
        {
            Secret = "MediReachUnitTestSecretKeyWithMoreThan32Chars!",
            Issuer = "MediReach.API",
            Audience = "MediReach.Client",
            ExpiryMinutes = 60
        });

        var (token, expires) = jwt.GenerateToken(new User
        {
            Id = "507f1f77bcf86cd799439011",
            AccountCode = "ACC-DOC-001",
            Name = "Dr. Chen Wei",
            Email = "chen.wei@medixhospital.in",
            Role = "Doctor",
            Department = "Cardiology",
            LinkedEntityId = "507f1f77bcf86cd799439022"
        });

        Assert.True(expires > DateTime.UtcNow);
        var parsed = new JwtSecurityTokenHandler().ReadJwtToken(token);
        Assert.Equal("Doctor", parsed.Claims.First(c => c.Type == ClaimTypes.Role).Value);
        Assert.Equal("chen.wei@medixhospital.in", parsed.Claims.First(c => c.Type == ClaimTypes.Email).Value);
    }

    [Fact]
    public void RolePermissions_EnforceStrictSeparationAcrossRoles()
    {
        var billing = RolePermissionsProvider.GetPermissions("Billing");
        Assert.True(billing.CanAccessBilling);
        Assert.False(billing.CanViewMedicalNotes);
        Assert.DoesNotContain("Patients", billing.Pages);

        var lab = RolePermissionsProvider.GetPermissions("Laboratory");
        Assert.True(lab.CanUpdateLabStatus);
        Assert.False(lab.CanAccessBilling);
        Assert.Equal(new[] { "Dashboard", "Laboratory" }, lab.Pages);

        var doctor = RolePermissionsProvider.GetPermissions("Doctor");
        Assert.True(doctor.CanPrescribe);
        Assert.True(doctor.CanViewMedicalNotes);
        Assert.False(doctor.CanManageDoctors);
        Assert.False(doctor.CanAccessBilling);

        var cleaner = RolePermissionsProvider.GetPermissions("Housekeeping");
        Assert.Single(cleaner.Pages);
        Assert.Equal("Dashboard", cleaner.Pages[0]);
    }

    [Fact]
    public void InputValidator_BlocksDoctorsInStaffAndParsesSchedule()
    {
        Assert.Throws<ValidationException>(() => InputValidator.ValidateNonDoctorStaff("Dr. Anita", "Cardiologist"));
        Assert.Throws<ValidationException>(() => InputValidator.ValidateNonDoctorStaff("Rahul Verma", "Senior Doctor"));

        Assert.Equal("2026-09-12", InputValidator.NormalizeIsoDate("Sep 12, 2026"));
        var days = InputValidator.ParseWorkingDayRange("Tue-Sat");
        Assert.Contains("Sat", days);
        Assert.DoesNotContain("Mon", days);
    }

    [Fact]
    public async Task BillingService_CalculatesInrTotalsAndRecordsPaymentsAccurately()
    {
        var pat = new Patient { Id = "p1", PatientCode = "P-001", Name = "Margaret Sullivan" };
        var patRepo = new InMemoryPatientRepo(new[] { pat });
        var invRepo = new InMemoryInvoiceRepo();
        var payRepo = new InMemoryPaymentRepo();
        var notifRepo = new InMemoryNotificationRepo();

        var service = new BillingService(invRepo, payRepo, patRepo, notifRepo);
        var billingActor = new AuthUserDto { UserId = "u4", Role = "Billing", Name = "Sneha Kulkarni" };

        var created = await service.CreateInvoiceAsync(new InvoiceUpsertDto
        {
            Patient = "Margaret Sullivan",
            Service = "Surgery + Room",
            ConsultationCharge = 1000m,
            RoomCharge = 2000m,
            TaxPercent = 10m,
            Discount = 300m,
            Insurance = 1000m,
            Status = "Partial"
        }, billingActor);

        Assert.Equal("INR", created.Currency);
        Assert.Equal(300m, created.TaxAmount);
        Assert.Equal(3000m, created.Total);
        Assert.Equal(1000m, created.Insurance);
        Assert.Equal(2000m, created.Balance);
        Assert.Equal("Partial", created.Status);

        var payment = await service.RecordPaymentAsync(created.Invoice, new RecordPaymentDto
        {
            Amount = 2000m,
            PaymentMethod = "UPI"
        }, billingActor);

        Assert.Equal(2000m, payment.Amount);
        var updated = await service.GetInvoiceByIdAsync(created.Invoice, billingActor);
        Assert.Equal(0m, updated.Balance);
        Assert.Equal("Paid", updated.Status);

        await Assert.ThrowsAsync<ValidationException>(() =>
            service.RecordPaymentAsync(created.Invoice, new RecordPaymentDto { Amount = 100m }, billingActor));
    }

    [Fact]
    public async Task AppointmentService_PreventsDoubleBookingAndLeaveBookings()
    {
        var pat1 = new Patient { Id = "p1", PatientCode = "P-001", Name = "Margaret Sullivan" };
        var pat2 = new Patient { Id = "p2", PatientCode = "P-002", Name = "Robert Kauffman" };
        var docAvail = new Doctor { Id = "d1", DoctorCode = "DOC-001", Name = "Dr. Chen Wei", DepartmentName = "Cardiology", Specialty = "Cardiology", WorkingDays = "Mon-Sat", Status = "Available" };
        var docLeave = new Doctor { Id = "d4", DoctorCode = "DOC-004", Name = "Dr. Fatima Al-Rashid", DepartmentName = "Orthopedics", Specialty = "Orthopedics", WorkingDays = "Mon-Fri", Status = "On Leave", LeaveStatus = "On Leave" };

        var patRepo = new InMemoryPatientRepo(new[] { pat1, pat2 });
        var docRepo = new InMemoryDoctorRepo(new[] { docAvail, docLeave });
        var deptRepo = new InMemoryDepartmentRepo();
        var schedRepo = new InMemoryScheduleRepo();
        var leaveRepo = new InMemoryLeaveRepo();
        var aptRepo = new InMemoryAppointmentRepo();
        var userRepo = new InMemoryUserRepo();
        var notifRepo = new InMemoryNotificationRepo();

        var docSvc = new DoctorService(docRepo, deptRepo, schedRepo, leaveRepo, aptRepo, patRepo, userRepo, new PasswordHasherService());
        var aptSvc = new AppointmentService(aptRepo, patRepo, docRepo, deptRepo, docSvc, notifRepo);
        var admin = new AuthUserDto { UserId = "u1", Role = "Administrator", Name = "James Dawson" };

        var first = await aptSvc.BookAsync(new AppointmentBookDto
        {
            Patient = "Margaret Sullivan",
            Doctor = "Dr. Chen Wei",
            Department = "Cardiology",
            Date = "2026-09-12",
            Time = "10:00 AM",
            AssignDoctorToPatient = true
        }, admin);

        Assert.Equal("Confirmed", first.Status);
        Assert.Equal("Dr. Chen Wei", pat1.AssignedDoctorName);

        await Assert.ThrowsAsync<ConflictException>(() => aptSvc.BookAsync(new AppointmentBookDto
        {
            Patient = "Robert Kauffman",
            Doctor = "Dr. Chen Wei",
            Department = "Cardiology",
            Date = "2026-09-12",
            Time = "10:00 AM"
        }, admin));

        await Assert.ThrowsAsync<ConflictException>(() => aptSvc.BookAsync(new AppointmentBookDto
        {
            Patient = "Robert Kauffman",
            Doctor = "Dr. Fatima Al-Rashid",
            Department = "Orthopedics",
            Date = "2026-09-11",
            Time = "10:00 AM"
        }, admin));
    }

    [Fact]
    public async Task LaboratoryService_EnforcesFourExactStatusesAndLinksReport()
    {
        var pat = new Patient { Id = "p1", PatientCode = "P-001", Name = "Margaret Sullivan" };
        var doc = new Doctor { Id = "d1", DoctorCode = "DOC-001", Name = "Dr. Chen Wei" };
        var labRepo = new InMemoryLabRepo();
        var svc = new LaboratoryService(labRepo, new InMemoryPatientRepo(new[] { pat }), new InMemoryDoctorRepo(new[] { doc }), new InMemoryNotificationRepo());

        var labActor = new AuthUserDto { UserId = "u3", Role = "Laboratory", Name = "Raghavendra Rao" };
        var req = await svc.CreateRequestAsync(new LaboratoryRequestCreateDto
        {
            Patient = "Margaret Sullivan",
            OrderedBy = "Dr. Chen Wei",
            Test = "Lipid Profile",
            Status = "Pending"
        }, labActor);

        await Assert.ThrowsAsync<ValidationException>(() => svc.UpdateStatusAsync(req.Id, "Scheduled", labActor));

        await svc.UpdateStatusAsync(req.Id, "Sample Collected", labActor);
        await svc.UpdateStatusAsync(req.Id, "Processing", labActor);
        var completed = await svc.AddReportAsync(req.Id, new LabReportUploadDto
        {
            Result = "LDL 110 mg/dL",
            ReportFile = "lipid-report.pdf"
        }, labActor);

        Assert.Equal("Completed", completed.Status);
        Assert.Equal("LDL 110 mg/dL", completed.Result);
        Assert.Equal("lipid-report.pdf", completed.ReportFile);
    }

    // Minimal in-memory repository test doubles
    private class BaseMemRepo<T> : IMongoRepository<T> where T : class
    {
        protected readonly List<T> Items;
        private readonly Func<T, string> _getId;
        private readonly Action<T, string> _setId;

        protected BaseMemRepo(IEnumerable<T>? seed, Func<T, string> getId, Action<T, string> setId)
        {
            Items = seed?.ToList() ?? new List<T>();
            _getId = getId;
            _setId = setId;
        }

        public IMongoCollection<T> Collection => throw new NotSupportedException();
        public Task<List<T>> GetAllAsync(CancellationToken ct = default) => Task.FromResult(Items.ToList());
        public Task<T?> GetByIdAsync(string id, CancellationToken ct = default) => Task.FromResult(Items.FirstOrDefault(x => _getId(x) == id));
        public Task<List<T>> FindAsync(Expression<Func<T, bool>> predicate, CancellationToken ct = default) => Task.FromResult(Items.Where(predicate.Compile()).ToList());
        public Task<T?> FindOneAsync(Expression<Func<T, bool>> predicate, CancellationToken ct = default) => Task.FromResult(Items.FirstOrDefault(predicate.Compile()));
        public Task<T> CreateAsync(T entity, CancellationToken ct = default)
        {
            if (string.IsNullOrEmpty(_getId(entity))) _setId(entity, Guid.NewGuid().ToString("N")[..24]);
            Items.Add(entity);
            return Task.FromResult(entity);
        }
        public Task<bool> ReplaceAsync(string id, T entity, CancellationToken ct = default)
        {
            var idx = Items.FindIndex(x => _getId(x) == id);
            if (idx < 0) return Task.FromResult(false);
            Items[idx] = entity;
            return Task.FromResult(true);
        }
        public Task<bool> DeleteAsync(string id, CancellationToken ct = default) => Task.FromResult(Items.RemoveAll(x => _getId(x) == id) > 0);
    }

    private class InMemoryPatientRepo : BaseMemRepo<Patient>, IPatientRepository
    {
        public InMemoryPatientRepo(IEnumerable<Patient> seed) : base(seed, p => p.Id, (p, id) => p.Id = id) { }
        public Task<Patient?> GetByCodeOrIdAsync(string idOrCode, CancellationToken ct = default)
            => Task.FromResult(Items.FirstOrDefault(p => p.Id == idOrCode || p.PatientCode == idOrCode));
        public Task<Patient?> GetByNameAsync(string name, CancellationToken ct = default)
            => Task.FromResult(Items.FirstOrDefault(p => p.Name.Equals(name, StringComparison.OrdinalIgnoreCase)));
        public Task<List<Patient>> SearchAsync(string? q, string? s, CancellationToken ct = default) => Task.FromResult(Items.ToList());
    }

    private class InMemoryDoctorRepo : BaseMemRepo<Doctor>, IDoctorRepository
    {
        public InMemoryDoctorRepo(IEnumerable<Doctor> seed) : base(seed, d => d.Id, (d, id) => d.Id = id) { }
        public Task<Doctor?> GetByCodeOrIdAsync(string idOrCode, CancellationToken ct = default)
            => Task.FromResult(Items.FirstOrDefault(d => d.Id == idOrCode || d.DoctorCode == idOrCode));
        public Task<Doctor?> GetByNameAsync(string name, CancellationToken ct = default)
            => Task.FromResult(Items.FirstOrDefault(d => d.Name.Equals(name, StringComparison.OrdinalIgnoreCase)));
        public Task<List<Doctor>> GetByDepartmentAsync(string dept, CancellationToken ct = default)
            => Task.FromResult(Items.Where(d => d.DepartmentName == dept).ToList());
    }

    private class InMemoryDepartmentRepo : BaseMemRepo<Department>, IDepartmentRepository
    {
        public InMemoryDepartmentRepo() : base(null, d => d.Id, (d, id) => d.Id = id) { }
        public Task<Department?> GetByNameAsync(string name, CancellationToken ct = default) => Task.FromResult<Department?>(null);
    }

    private class InMemoryScheduleRepo : BaseMemRepo<DoctorSchedule>, IDoctorScheduleRepository
    {
        public InMemoryScheduleRepo() : base(null, s => s.Id, (s, id) => s.Id = id) { }
        public Task<DoctorSchedule?> GetByDoctorIdAsync(string doctorId, CancellationToken ct = default) => Task.FromResult<DoctorSchedule?>(null);
    }

    private class InMemoryLeaveRepo : BaseMemRepo<DoctorLeave>, IDoctorLeaveRepository
    {
        public InMemoryLeaveRepo() : base(null, l => l.Id, (l, id) => l.Id = id) { }
        public Task<List<DoctorLeave>> GetByDoctorIdAsync(string doctorId, CancellationToken ct = default) => Task.FromResult(new List<DoctorLeave>());
    }

    private class InMemoryUserRepo : BaseMemRepo<User>, IUserRepository
    {
        public InMemoryUserRepo() : base(null, u => u.Id, (u, id) => u.Id = id) { }
        public Task<User?> GetByEmailAsync(string email, CancellationToken ct = default) => Task.FromResult<User?>(null);
        public Task<User?> GetByLinkedEntityIdAsync(string id, CancellationToken ct = default) => Task.FromResult<User?>(null);
        public Task<List<User>> GetActiveUsersAsync(CancellationToken ct = default) => Task.FromResult(Items);
        public Task<bool> UpdatePasswordHashAsync(string userId, string hash, CancellationToken ct = default) => Task.FromResult(true);
        public Task<bool> UpdateStatusByLinkedIdAsync(string id, string status, CancellationToken ct = default) => Task.FromResult(true);
    }

    private class InMemoryAppointmentRepo : BaseMemRepo<Appointment>, IAppointmentRepository
    {
        public InMemoryAppointmentRepo() : base(null, a => a.Id, (a, id) => a.Id = id) { }
        public Task<Appointment?> GetByCodeOrIdAsync(string idOrCode, CancellationToken ct = default)
            => Task.FromResult(Items.FirstOrDefault(a => a.Id == idOrCode || a.AppointmentCode == idOrCode));
        public Task<List<Appointment>> GetByPatientIdAsync(string patientId, CancellationToken ct = default)
            => Task.FromResult(Items.Where(a => a.PatientId == patientId).ToList());
        public Task<List<Appointment>> GetByDoctorIdAsync(string doctorId, CancellationToken ct = default)
            => Task.FromResult(Items.Where(a => a.DoctorId == doctorId).ToList());
        public Task<List<Appointment>> GetByDepartmentAsync(string department, CancellationToken ct = default)
            => Task.FromResult(Items.Where(a => a.DepartmentName == department).ToList());
        public Task<Appointment?> FindSlotConflictAsync(string doctorId, string appointmentDate, string timeSlot, string? excludeId = null, CancellationToken ct = default)
            => Task.FromResult(Items.FirstOrDefault(a => a.DoctorId == doctorId && a.AppointmentDate == appointmentDate && a.TimeSlot == timeSlot && a.Status != "Cancelled" && a.Id != excludeId));
    }

    private class InMemoryInvoiceRepo : BaseMemRepo<Invoice>, IInvoiceRepository
    {
        public InMemoryInvoiceRepo() : base(null, i => i.Id, (i, id) => i.Id = id) { }
        public Task<Invoice?> GetByCodeOrIdAsync(string idOrCode, CancellationToken ct = default)
            => Task.FromResult(Items.FirstOrDefault(i => i.Id == idOrCode || i.InvoiceCode == idOrCode));
        public Task<List<Invoice>> GetByPatientIdAsync(string patientId, CancellationToken ct = default)
            => Task.FromResult(Items.Where(i => i.PatientId == patientId).ToList());
        public Task<List<Invoice>> GetPendingInvoicesAsync(CancellationToken ct = default)
            => Task.FromResult(Items.Where(i => i.Status == "Pending" || i.Status == "Partial").ToList());
    }

    private class InMemoryPaymentRepo : BaseMemRepo<Payment>, IPaymentRepository
    {
        public InMemoryPaymentRepo() : base(null, p => p.Id, (p, id) => p.Id = id) { }
        public Task<List<Payment>> GetByInvoiceIdAsync(string invoiceId, CancellationToken ct = default)
            => Task.FromResult(Items.Where(p => p.InvoiceId == invoiceId || p.InvoiceCode == invoiceId).ToList());
        public Task<List<Payment>> GetByPatientIdAsync(string patientId, CancellationToken ct = default)
            => Task.FromResult(Items.Where(p => p.PatientId == patientId).ToList());
    }

    private class InMemoryLabRepo : ILaboratoryRepository
    {
        private readonly List<LaboratoryRequest> _reqs = new();
        private readonly List<LaboratoryReport> _reps = new();
        public Task<List<LaboratoryRequest>> GetAllRequestsAsync(CancellationToken ct = default) => Task.FromResult(_reqs.ToList());
        public Task<LaboratoryRequest?> GetRequestByCodeOrIdAsync(string idOrCode, CancellationToken ct = default) => Task.FromResult(_reqs.FirstOrDefault(r => r.Id == idOrCode || r.RequestCode == idOrCode));
        public Task<List<LaboratoryRequest>> GetRequestsByPatientIdAsync(string patientId, CancellationToken ct = default) => Task.FromResult(_reqs.Where(r => r.PatientId == patientId).ToList());
        public Task<LaboratoryRequest> CreateRequestAsync(LaboratoryRequest req, CancellationToken ct = default) { req.Id = Guid.NewGuid().ToString("N")[..24]; _reqs.Add(req); return Task.FromResult(req); }
        public Task<bool> ReplaceRequestAsync(string id, LaboratoryRequest req, CancellationToken ct = default) => Task.FromResult(true);
        public Task<List<LaboratoryReport>> GetAllReportsAsync(CancellationToken ct = default) => Task.FromResult(_reps.ToList());
        public Task<LaboratoryReport?> GetReportByRequestIdAsync(string requestId, CancellationToken ct = default) => Task.FromResult(_reps.FirstOrDefault(r => r.LaboratoryRequestId == requestId));
        public Task<List<LaboratoryReport>> GetReportsByPatientIdAsync(string patientId, CancellationToken ct = default) => Task.FromResult(_reps.Where(r => r.PatientId == patientId).ToList());
        public Task<LaboratoryReport> UpsertReportAsync(LaboratoryReport report, CancellationToken ct = default)
        {
            _reps.RemoveAll(r => r.LaboratoryRequestId == report.LaboratoryRequestId);
            report.Id = Guid.NewGuid().ToString("N")[..24];
            _reps.Add(report);
            return Task.FromResult(report);
        }
    }

    private class InMemoryNotificationRepo : BaseMemRepo<Notification>, INotificationRepository
    {
        public InMemoryNotificationRepo() : base(null, n => n.Id, (n, id) => n.Id = id) { }
        public Task<List<Notification>> GetForUserAsync(string userId, string role, CancellationToken ct = default) => Task.FromResult(Items.ToList());
        public Task<bool> MarkAsReadAsync(string notificationId, string userId, CancellationToken ct = default) => Task.FromResult(true);
        public Task MarkAllAsReadAsync(string userId, string role, CancellationToken ct = default) => Task.CompletedTask;
    }
}
