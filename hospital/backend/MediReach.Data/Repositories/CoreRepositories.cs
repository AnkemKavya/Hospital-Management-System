using MediReach.Data.Interfaces;
using MediReach.Data.MongoDB;
using MediReach.Models.Constants;
using MediReach.Models.Entities;
using MongoDB.Bson;
using MongoDB.Driver;

namespace MediReach.Data.Repositories;

public class UserRepository : MongoRepository<User>, IUserRepository
{
    public UserRepository(MongoDbContext ctx) : base(ctx, CollectionNames.Users) { }

    public async Task<User?> GetByEmailAsync(string email, CancellationToken ct = default)
    {
        var normalized = email.Trim().ToLowerInvariant();
        return await Collection.Find(u => u.Email.ToLower() == normalized).FirstOrDefaultAsync(ct);
    }

    public Task<User?> GetByLinkedEntityIdAsync(string linkedEntityId, CancellationToken ct = default)
        => FindOneAsync(u => u.LinkedEntityId == linkedEntityId || u.LinkedCode == linkedEntityId, ct);

    public Task<List<User>> GetActiveUsersAsync(CancellationToken ct = default)
        => FindAsync(u => u.Status == "Active", ct);

    public async Task<bool> UpdatePasswordHashAsync(string userId, string passwordHash, CancellationToken ct = default)
    {
        var update = Builders<User>.Update
            .Set(u => u.PasswordHash, passwordHash)
            .Set(u => u.UpdatedAtUtc, DateTime.UtcNow);
        var res = await Collection.UpdateOneAsync(IdFilter(userId), update, cancellationToken: ct);
        return res.ModifiedCount > 0;
    }

    public async Task<bool> UpdateStatusByLinkedIdAsync(string linkedEntityId, string status, CancellationToken ct = default)
    {
        var filter = Builders<User>.Filter.Or(
            Builders<User>.Filter.Eq(u => u.LinkedEntityId, linkedEntityId),
            Builders<User>.Filter.Eq(u => u.LinkedCode, linkedEntityId),
            ObjectId.TryParse(linkedEntityId, out var objId) ? Builders<User>.Filter.Eq("_id", objId) : Builders<User>.Filter.Eq(u => u.Id, linkedEntityId)
        );
        var update = Builders<User>.Update.Set(u => u.Status, status).Set(u => u.UpdatedAtUtc, DateTime.UtcNow);
        var res = await Collection.UpdateOneAsync(filter, update, cancellationToken: ct);
        return res.ModifiedCount > 0;
    }
}

public class PatientRepository : MongoRepository<Patient>, IPatientRepository
{
    public PatientRepository(MongoDbContext ctx) : base(ctx, CollectionNames.Patients) { }

    public async Task<Patient?> GetByCodeOrIdAsync(string idOrCode, CancellationToken ct = default)
    {
        if (ObjectId.TryParse(idOrCode, out _))
        {
            var byId = await GetByIdAsync(idOrCode, ct);
            if (byId != null) return byId;
        }
        return await FindOneAsync(p => p.PatientCode == idOrCode, ct);
    }

    public Task<Patient?> GetByNameAsync(string name, CancellationToken ct = default)
        => FindOneAsync(p => p.Name.ToLower() == name.Trim().ToLower() && p.IsActive, ct);

    public async Task<List<Patient>> SearchAsync(string? query, string? status, CancellationToken ct = default)
    {
        var all = await FindAsync(p => p.IsActive, ct);
        return all.Where(p =>
        {
            if (!string.IsNullOrWhiteSpace(status) && status != "All" && !string.Equals(p.Status, status, StringComparison.OrdinalIgnoreCase))
                return false;
            if (string.IsNullOrWhiteSpace(query)) return true;
            var q = query.Trim().ToLowerInvariant();
            return p.Name.ToLowerInvariant().Contains(q)
                   || p.PatientCode.ToLowerInvariant().Contains(q)
                   || p.Condition.ToLowerInvariant().Contains(q)
                   || p.Phone.ToLowerInvariant().Contains(q)
                   || p.Email.ToLowerInvariant().Contains(q);
        }).OrderByDescending(p => p.CreatedAtUtc).ToList();
    }
}

public class DoctorRepository : MongoRepository<Doctor>, IDoctorRepository
{
    public DoctorRepository(MongoDbContext ctx) : base(ctx, CollectionNames.Doctors) { }

    public async Task<Doctor?> GetByCodeOrIdAsync(string idOrCode, CancellationToken ct = default)
    {
        if (ObjectId.TryParse(idOrCode, out _))
        {
            var byId = await GetByIdAsync(idOrCode, ct);
            if (byId != null) return byId;
        }
        return await FindOneAsync(d => d.DoctorCode == idOrCode, ct);
    }

    public Task<Doctor?> GetByNameAsync(string name, CancellationToken ct = default)
        => FindOneAsync(d => d.Name.ToLower() == name.Trim().ToLower() && d.IsActive, ct);

    public Task<List<Doctor>> GetByDepartmentAsync(string department, CancellationToken ct = default)
        => FindAsync(d => d.IsActive && (d.DepartmentName.ToLower() == department.Trim().ToLower() || d.Specialty.ToLower() == department.Trim().ToLower()), ct);
}

public class StaffRepository : MongoRepository<Staff>, IStaffRepository
{
    public StaffRepository(MongoDbContext ctx) : base(ctx, CollectionNames.Staff) { }

    public async Task<Staff?> GetByCodeOrIdAsync(string idOrCode, CancellationToken ct = default)
    {
        if (ObjectId.TryParse(idOrCode, out _))
        {
            var byId = await GetByIdAsync(idOrCode, ct);
            if (byId != null) return byId;
        }
        return await FindOneAsync(s => s.StaffCode == idOrCode, ct);
    }

    public async Task<List<Staff>> SearchAsync(string? query, string? department, string? designation, string? employmentStatus, CancellationToken ct = default)
    {
        var all = await FindAsync(s => s.IsActive, ct);
        return all.Where(s =>
        {
            if (!string.IsNullOrWhiteSpace(department) && department != "All" && !string.Equals(s.Department, department, StringComparison.OrdinalIgnoreCase))
                return false;
            if (!string.IsNullOrWhiteSpace(designation) && designation != "All" && !string.Equals(s.Designation, designation, StringComparison.OrdinalIgnoreCase))
                return false;
            if (!string.IsNullOrWhiteSpace(employmentStatus) && employmentStatus != "All" && !string.Equals(s.EmploymentStatus, employmentStatus, StringComparison.OrdinalIgnoreCase))
                return false;
            if (string.IsNullOrWhiteSpace(query)) return true;
            var q = query.Trim().ToLowerInvariant();
            return s.StaffCode.ToLowerInvariant().Contains(q)
                   || s.Name.ToLowerInvariant().Contains(q)
                   || s.Department.ToLowerInvariant().Contains(q)
                   || s.Designation.ToLowerInvariant().Contains(q)
                   || s.Email.ToLowerInvariant().Contains(q)
                   || s.Phone.ToLowerInvariant().Contains(q);
        }).OrderByDescending(s => s.CreatedAtUtc).ToList();
    }
}

public class DepartmentRepository : MongoRepository<Department>, IDepartmentRepository
{
    public DepartmentRepository(MongoDbContext ctx) : base(ctx, CollectionNames.Departments) { }
    public Task<Department?> GetByNameAsync(string name, CancellationToken ct = default)
        => FindOneAsync(d => d.Name.ToLower() == name.Trim().ToLower(), ct);
}

public class DoctorScheduleRepository : MongoRepository<DoctorSchedule>, IDoctorScheduleRepository
{
    public DoctorScheduleRepository(MongoDbContext ctx) : base(ctx, CollectionNames.DoctorSchedules) { }
    public Task<DoctorSchedule?> GetByDoctorIdAsync(string doctorId, CancellationToken ct = default)
        => FindOneAsync(s => s.DoctorId == doctorId, ct);
}

public class DoctorLeaveRepository : MongoRepository<DoctorLeave>, IDoctorLeaveRepository
{
    public DoctorLeaveRepository(MongoDbContext ctx) : base(ctx, CollectionNames.DoctorLeaves) { }
    public Task<List<DoctorLeave>> GetByDoctorIdAsync(string doctorId, CancellationToken ct = default)
        => FindAsync(l => l.DoctorId == doctorId && l.Status == "Active", ct);
}
