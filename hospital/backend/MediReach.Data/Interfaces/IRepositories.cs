using System.Linq.Expressions;
using MediReach.Models.Entities;
using MongoDB.Driver;

namespace MediReach.Data.Interfaces;

public interface IMongoRepository<T> where T : class
{
    IMongoCollection<T> Collection { get; }
    Task<List<T>> GetAllAsync(CancellationToken ct = default);
    Task<T?> GetByIdAsync(string id, CancellationToken ct = default);
    Task<List<T>> FindAsync(Expression<Func<T, bool>> predicate, CancellationToken ct = default);
    Task<T?> FindOneAsync(Expression<Func<T, bool>> predicate, CancellationToken ct = default);
    Task<T> CreateAsync(T entity, CancellationToken ct = default);
    Task<bool> ReplaceAsync(string id, T entity, CancellationToken ct = default);
    Task<bool> DeleteAsync(string id, CancellationToken ct = default);
}

public interface IUserRepository : IMongoRepository<User>
{
    Task<User?> GetByEmailAsync(string email, CancellationToken ct = default);
    Task<User?> GetByLinkedEntityIdAsync(string linkedEntityId, CancellationToken ct = default);
    Task<List<User>> GetActiveUsersAsync(CancellationToken ct = default);
    Task<bool> UpdatePasswordHashAsync(string userId, string passwordHash, CancellationToken ct = default);
    Task<bool> UpdateStatusByLinkedIdAsync(string linkedEntityId, string status, CancellationToken ct = default);
}

public interface IPatientRepository : IMongoRepository<Patient>
{
    Task<Patient?> GetByCodeOrIdAsync(string idOrCode, CancellationToken ct = default);
    Task<Patient?> GetByNameAsync(string name, CancellationToken ct = default);
    Task<List<Patient>> SearchAsync(string? query, string? status, CancellationToken ct = default);
}

public interface IDoctorRepository : IMongoRepository<Doctor>
{
    Task<Doctor?> GetByCodeOrIdAsync(string idOrCode, CancellationToken ct = default);
    Task<Doctor?> GetByNameAsync(string name, CancellationToken ct = default);
    Task<List<Doctor>> GetByDepartmentAsync(string department, CancellationToken ct = default);
}

public interface IStaffRepository : IMongoRepository<Staff>
{
    Task<Staff?> GetByCodeOrIdAsync(string idOrCode, CancellationToken ct = default);
    Task<List<Staff>> SearchAsync(string? query, string? department, string? designation, string? employmentStatus, CancellationToken ct = default);
}

public interface IDepartmentRepository : IMongoRepository<Department>
{
    Task<Department?> GetByNameAsync(string name, CancellationToken ct = default);
}

public interface IDoctorScheduleRepository : IMongoRepository<DoctorSchedule>
{
    Task<DoctorSchedule?> GetByDoctorIdAsync(string doctorId, CancellationToken ct = default);
}

public interface IDoctorLeaveRepository : IMongoRepository<DoctorLeave>
{
    Task<List<DoctorLeave>> GetByDoctorIdAsync(string doctorId, CancellationToken ct = default);
}

public interface IAppointmentRepository : IMongoRepository<Appointment>
{
    Task<Appointment?> GetByCodeOrIdAsync(string idOrCode, CancellationToken ct = default);
    Task<List<Appointment>> GetByPatientIdAsync(string patientId, CancellationToken ct = default);
    Task<List<Appointment>> GetByDoctorIdAsync(string doctorId, CancellationToken ct = default);
    Task<List<Appointment>> GetByDepartmentAsync(string department, CancellationToken ct = default);
    Task<Appointment?> FindSlotConflictAsync(string doctorId, string appointmentDate, string timeSlot, string? excludeId = null, CancellationToken ct = default);
}

public interface IAdmissionRepository : IMongoRepository<Admission>
{
    Task<Admission?> GetByCodeOrIdAsync(string idOrCode, CancellationToken ct = default);
    Task<List<Admission>> GetByPatientIdAsync(string patientId, CancellationToken ct = default);
    Task<List<Admission>> GetByCategoryAsync(string category, CancellationToken ct = default);
}

public interface IInvoiceRepository : IMongoRepository<Invoice>
{
    Task<Invoice?> GetByCodeOrIdAsync(string idOrCode, CancellationToken ct = default);
    Task<List<Invoice>> GetByPatientIdAsync(string patientId, CancellationToken ct = default);
    Task<List<Invoice>> GetPendingInvoicesAsync(CancellationToken ct = default);
}

public interface IPaymentRepository : IMongoRepository<Payment>
{
    Task<List<Payment>> GetByInvoiceIdAsync(string invoiceId, CancellationToken ct = default);
    Task<List<Payment>> GetByPatientIdAsync(string patientId, CancellationToken ct = default);
}

public interface IMedicineRepository : IMongoRepository<Medicine>
{
    Task<Medicine?> GetByCodeOrIdAsync(string idOrCode, CancellationToken ct = default);
    Task<List<Medicine>> GetLowStockAsync(CancellationToken ct = default);
}

public interface ILaboratoryRepository
{
    Task<List<LaboratoryRequest>> GetAllRequestsAsync(CancellationToken ct = default);
    Task<LaboratoryRequest?> GetRequestByCodeOrIdAsync(string idOrCode, CancellationToken ct = default);
    Task<List<LaboratoryRequest>> GetRequestsByPatientIdAsync(string patientId, CancellationToken ct = default);
    Task<LaboratoryRequest> CreateRequestAsync(LaboratoryRequest req, CancellationToken ct = default);
    Task<bool> ReplaceRequestAsync(string id, LaboratoryRequest req, CancellationToken ct = default);

    Task<List<LaboratoryReport>> GetAllReportsAsync(CancellationToken ct = default);
    Task<LaboratoryReport?> GetReportByRequestIdAsync(string requestId, CancellationToken ct = default);
    Task<List<LaboratoryReport>> GetReportsByPatientIdAsync(string patientId, CancellationToken ct = default);
    Task<LaboratoryReport> UpsertReportAsync(LaboratoryReport report, CancellationToken ct = default);
}

public interface IPrescriptionRepository : IMongoRepository<Prescription>
{
    Task<List<Prescription>> GetByPatientIdAsync(string patientId, CancellationToken ct = default);
}

public interface INotificationRepository : IMongoRepository<Notification>
{
    Task<List<Notification>> GetForUserAsync(string userId, string role, CancellationToken ct = default);
    Task<bool> MarkAsReadAsync(string notificationId, string userId, CancellationToken ct = default);
    Task MarkAllAsReadAsync(string userId, string role, CancellationToken ct = default);
}

public interface ISettingsRepository
{
    Task<HospitalSettings> GetOrCreateAsync(CancellationToken ct = default);
    Task<HospitalSettings> SaveAsync(HospitalSettings settings, CancellationToken ct = default);
}
