using MediReach.Data.Interfaces;
using MediReach.Data.MongoDB;
using MediReach.Models.Constants;
using MediReach.Models.Entities;
using MongoDB.Bson;
using MongoDB.Driver;

namespace MediReach.Data.Repositories;

public class AppointmentRepository : MongoRepository<Appointment>, IAppointmentRepository
{
    public AppointmentRepository(MongoDbContext ctx) : base(ctx, CollectionNames.Appointments) { }

    public async Task<Appointment?> GetByCodeOrIdAsync(string idOrCode, CancellationToken ct = default)
    {
        if (ObjectId.TryParse(idOrCode, out _))
        {
            var byId = await GetByIdAsync(idOrCode, ct);
            if (byId != null) return byId;
        }
        return await FindOneAsync(a => a.AppointmentCode == idOrCode, ct);
    }

    public Task<List<Appointment>> GetByPatientIdAsync(string patientId, CancellationToken ct = default)
        => FindAsync(a => a.PatientId == patientId, ct);

    public Task<List<Appointment>> GetByDoctorIdAsync(string doctorId, CancellationToken ct = default)
        => FindAsync(a => a.DoctorId == doctorId, ct);

    public Task<List<Appointment>> GetByDepartmentAsync(string department, CancellationToken ct = default)
        => FindAsync(a => a.DepartmentName.ToLower() == department.Trim().ToLower(), ct);

    public async Task<Appointment?> FindSlotConflictAsync(string doctorId, string appointmentDate, string timeSlot, string? excludeId = null, CancellationToken ct = default)
    {
        var matches = await Collection.Find(a =>
            a.DoctorId == doctorId &&
            a.AppointmentDate == appointmentDate &&
            a.TimeSlot == timeSlot &&
            a.Status != "Cancelled"
        ).ToListAsync(ct);

        return matches.FirstOrDefault(a => string.IsNullOrEmpty(excludeId) || (a.Id != excludeId && a.AppointmentCode != excludeId));
    }
}

public class AdmissionRepository : MongoRepository<Admission>, IAdmissionRepository
{
    public AdmissionRepository(MongoDbContext ctx) : base(ctx, CollectionNames.Admissions) { }

    public async Task<Admission?> GetByCodeOrIdAsync(string idOrCode, CancellationToken ct = default)
    {
        if (ObjectId.TryParse(idOrCode, out _))
        {
            var byId = await GetByIdAsync(idOrCode, ct);
            if (byId != null) return byId;
        }
        return await FindOneAsync(a => a.AdmissionCode == idOrCode, ct);
    }

    public Task<List<Admission>> GetByPatientIdAsync(string patientId, CancellationToken ct = default)
        => FindAsync(a => a.PatientId == patientId, ct);

    public Task<List<Admission>> GetByCategoryAsync(string category, CancellationToken ct = default)
        => FindAsync(a => a.AdmissionCategory.ToLower() == category.Trim().ToLower(), ct);
}

public class InvoiceRepository : MongoRepository<Invoice>, IInvoiceRepository
{
    public InvoiceRepository(MongoDbContext ctx) : base(ctx, CollectionNames.Invoices) { }

    public async Task<Invoice?> GetByCodeOrIdAsync(string idOrCode, CancellationToken ct = default)
    {
        if (ObjectId.TryParse(idOrCode, out _))
        {
            var byId = await GetByIdAsync(idOrCode, ct);
            if (byId != null) return byId;
        }
        return await FindOneAsync(i => i.InvoiceCode == idOrCode, ct);
    }

    public Task<List<Invoice>> GetByPatientIdAsync(string patientId, CancellationToken ct = default)
        => FindAsync(i => i.PatientId == patientId, ct);

    public Task<List<Invoice>> GetPendingInvoicesAsync(CancellationToken ct = default)
        => FindAsync(i => i.Status == "Pending" || i.Status == "Partial", ct);
}

public class PaymentRepository : MongoRepository<Payment>, IPaymentRepository
{
    public PaymentRepository(MongoDbContext ctx) : base(ctx, CollectionNames.Payments) { }

    public Task<List<Payment>> GetByInvoiceIdAsync(string invoiceId, CancellationToken ct = default)
        => FindAsync(p => p.InvoiceId == invoiceId || p.InvoiceCode == invoiceId, ct);

    public Task<List<Payment>> GetByPatientIdAsync(string patientId, CancellationToken ct = default)
        => FindAsync(p => p.PatientId == patientId, ct);
}

public class MedicineRepository : MongoRepository<Medicine>, IMedicineRepository
{
    public MedicineRepository(MongoDbContext ctx) : base(ctx, CollectionNames.Medicines) { }

    public async Task<Medicine?> GetByCodeOrIdAsync(string idOrCode, CancellationToken ct = default)
    {
        if (ObjectId.TryParse(idOrCode, out _))
        {
            var byId = await GetByIdAsync(idOrCode, ct);
            if (byId != null) return byId;
        }
        return await FindOneAsync(m => m.MedicineCode == idOrCode, ct);
    }

    public async Task<List<Medicine>> GetLowStockAsync(CancellationToken ct = default)
    {
        var all = await GetAllAsync(ct);
        return all.Where(m => m.Stock <= m.ReorderLevel).ToList();
    }
}

public class LaboratoryRepository : ILaboratoryRepository
{
    private readonly IMongoCollection<LaboratoryRequest> _requests;
    private readonly IMongoCollection<LaboratoryReport> _reports;

    public LaboratoryRepository(MongoDbContext ctx)
    {
        _requests = ctx.GetCollection<LaboratoryRequest>(CollectionNames.LaboratoryRequests);
        _reports = ctx.GetCollection<LaboratoryReport>(CollectionNames.LaboratoryReports);
    }

    public async Task<List<LaboratoryRequest>> GetAllRequestsAsync(CancellationToken ct = default)
        => await _requests.Find(_ => true).SortByDescending(r => r.CreatedAtUtc).ToListAsync(ct);

    public async Task<LaboratoryRequest?> GetRequestByCodeOrIdAsync(string idOrCode, CancellationToken ct = default)
    {
        if (ObjectId.TryParse(idOrCode, out var oid))
        {
            var byId = await _requests.Find(Builders<LaboratoryRequest>.Filter.Eq("_id", oid)).FirstOrDefaultAsync(ct);
            if (byId != null) return byId;
        }
        return await _requests.Find(r => r.RequestCode == idOrCode).FirstOrDefaultAsync(ct);
    }

    public async Task<List<LaboratoryRequest>> GetRequestsByPatientIdAsync(string patientId, CancellationToken ct = default)
        => await _requests.Find(r => r.PatientId == patientId).ToListAsync(ct);

    public async Task<LaboratoryRequest> CreateRequestAsync(LaboratoryRequest req, CancellationToken ct = default)
    {
        await _requests.InsertOneAsync(req, cancellationToken: ct);
        return req;
    }

    public async Task<bool> ReplaceRequestAsync(string id, LaboratoryRequest req, CancellationToken ct = default)
    {
        var filter = ObjectId.TryParse(id, out var oid)
            ? Builders<LaboratoryRequest>.Filter.Eq("_id", oid)
            : Builders<LaboratoryRequest>.Filter.Eq(r => r.Id, id);
        var res = await _requests.ReplaceOneAsync(filter, req, cancellationToken: ct);
        return res.IsAcknowledged && res.ModifiedCount > 0;
    }

    public async Task<List<LaboratoryReport>> GetAllReportsAsync(CancellationToken ct = default)
        => await _reports.Find(_ => true).SortByDescending(r => r.CompletedAtUtc).ToListAsync(ct);

    public async Task<LaboratoryReport?> GetReportByRequestIdAsync(string requestId, CancellationToken ct = default)
        => await _reports.Find(r => r.LaboratoryRequestId == requestId).FirstOrDefaultAsync(ct);

    public async Task<List<LaboratoryReport>> GetReportsByPatientIdAsync(string patientId, CancellationToken ct = default)
        => await _reports.Find(r => r.PatientId == patientId).ToListAsync(ct);

    public async Task<LaboratoryReport> UpsertReportAsync(LaboratoryReport report, CancellationToken ct = default)
    {
        var existing = await GetReportByRequestIdAsync(report.LaboratoryRequestId, ct);
        if (existing != null)
        {
            report.Id = existing.Id;
            if (string.IsNullOrEmpty(report.ReportCode)) report.ReportCode = existing.ReportCode;
            await _reports.ReplaceOneAsync(Builders<LaboratoryReport>.Filter.Eq("_id", ObjectId.Parse(existing.Id)), report, cancellationToken: ct);
            return report;
        }
        await _reports.InsertOneAsync(report, cancellationToken: ct);
        return report;
    }
}

public class PrescriptionRepository : MongoRepository<Prescription>, IPrescriptionRepository
{
    public PrescriptionRepository(MongoDbContext ctx) : base(ctx, CollectionNames.Prescriptions) { }
    public Task<List<Prescription>> GetByPatientIdAsync(string patientId, CancellationToken ct = default)
        => FindAsync(p => p.PatientId == patientId, ct);
}

public class NotificationRepository : MongoRepository<Notification>, INotificationRepository
{
    public NotificationRepository(MongoDbContext ctx) : base(ctx, CollectionNames.Notifications) { }

    public async Task<List<Notification>> GetForUserAsync(string userId, string role, CancellationToken ct = default)
    {
        var all = await Collection.Find(_ => true).SortByDescending(n => n.CreatedAtUtc).ToListAsync(ct);
        return all.Where(n =>
            (string.IsNullOrEmpty(n.TargetUserId) || n.TargetUserId == userId) &&
            (n.TargetRoles.Count == 0 || n.TargetRoles.Contains(role, StringComparer.OrdinalIgnoreCase) || role == "Administrator")
        ).ToList();
    }

    public async Task<bool> MarkAsReadAsync(string notificationId, string userId, CancellationToken ct = default)
    {
        var n = await GetByIdAsync(notificationId, ct);
        if (n == null) return false;
        n.IsRead = true;
        if (!n.ReadByUserIds.Contains(userId)) n.ReadByUserIds.Add(userId);
        return await ReplaceAsync(notificationId, n, ct);
    }

    public async Task MarkAllAsReadAsync(string userId, string role, CancellationToken ct = default)
    {
        var list = await GetForUserAsync(userId, role, ct);
        foreach (var n in list)
        {
            n.IsRead = true;
            if (!n.ReadByUserIds.Contains(userId)) n.ReadByUserIds.Add(userId);
            await ReplaceAsync(n.Id, n, ct);
        }
    }
}

public class SettingsRepository : ISettingsRepository
{
    private readonly IMongoCollection<HospitalSettings> _collection;

    public SettingsRepository(MongoDbContext ctx)
    {
        _collection = ctx.GetCollection<HospitalSettings>(CollectionNames.HospitalSettings);
    }

    public async Task<HospitalSettings> GetOrCreateAsync(CancellationToken ct = default)
    {
        var existing = await _collection.Find(_ => true).FirstOrDefaultAsync(ct);
        if (existing != null) return existing;
        var defaults = new HospitalSettings();
        await _collection.InsertOneAsync(defaults, cancellationToken: ct);
        return defaults;
    }

    public async Task<HospitalSettings> SaveAsync(HospitalSettings settings, CancellationToken ct = default)
    {
        var existing = await _collection.Find(_ => true).FirstOrDefaultAsync(ct);
        if (existing == null)
        {
            await _collection.InsertOneAsync(settings, cancellationToken: ct);
            return settings;
        }
        settings.Id = existing.Id;
        await _collection.ReplaceOneAsync(Builders<HospitalSettings>.Filter.Eq("_id", ObjectId.Parse(existing.Id)), settings, cancellationToken: ct);
        return settings;
    }
}
