using MediReach.Business.DTOs;
using MediReach.Models.Entities;

namespace MediReach.Business.Interfaces;

public interface IAuthService
{
    Task<List<AuthUserDto>> GetLoginDirectoryAsync(CancellationToken ct = default);
    Task<LoginResponseDto> LoginAsync(LoginRequestDto request, CancellationToken ct = default);
    Task<AuthUserDto> GetCurrentUserAsync(string userId, CancellationToken ct = default);
    Task ResetPasswordAsync(ResetPasswordRequestDto request, AuthUserDto? actor, CancellationToken ct = default);
    Task UpdateAccountStatusAsync(string linkedIdOrUserId, string status, AuthUserDto actor, CancellationToken ct = default);
    RolePermissionDto GetPermissionsForRole(string role);
}

public interface IPatientService
{
    Task<List<PatientDto>> GetAllAsync(AuthUserDto actor, string? query, string? status, CancellationToken ct = default);
    Task<PatientDto> GetByIdAsync(string idOrCode, AuthUserDto actor, CancellationToken ct = default);
    Task<PatientProfileDto> GetCompleteProfileAsync(string idOrCode, AuthUserDto actor, CancellationToken ct = default);
    Task<PatientDto> CreateAsync(PatientUpsertDto dto, AuthUserDto actor, CancellationToken ct = default);
    Task<PatientDto> UpdateAsync(string idOrCode, PatientUpsertDto dto, AuthUserDto actor, CancellationToken ct = default);
    Task DeleteOrDeactivateAsync(string idOrCode, AuthUserDto actor, CancellationToken ct = default);
    Task<MedicalHistoryEntry> AddMedicalHistoryAsync(string patientIdOrCode, MedicalHistoryCreateDto dto, AuthUserDto actor, CancellationToken ct = default);
    Task<VitalRecord> AddVitalRecordAsync(string patientIdOrCode, VitalCreateDto dto, AuthUserDto actor, CancellationToken ct = default);
    Task<PatientDocumentRecord> AddDocumentAsync(string patientIdOrCode, PatientDocumentCreateDto dto, AuthUserDto actor, CancellationToken ct = default);
    Task<List<PrescriptionDto>> GetPrescriptionsAsync(AuthUserDto actor, CancellationToken ct = default);
    Task<PrescriptionDto> AddPrescriptionAsync(PrescriptionCreateDto dto, AuthUserDto actor, CancellationToken ct = default);
}

public interface IDoctorService
{
    Task<List<DoctorDto>> GetAllAsync(string? department, CancellationToken ct = default);
    Task<DoctorDto> GetByIdAsync(string idOrCode, CancellationToken ct = default);
    Task<DoctorAvailabilityResponseDto> GetAvailabilityAsync(string doctorIdOrName, string? date, CancellationToken ct = default);
    Task<List<AppointmentDto>> GetDoctorAppointmentsAsync(string idOrCode, AuthUserDto actor, CancellationToken ct = default);
    Task<DoctorDto> CreateAsync(DoctorUpsertDto dto, AuthUserDto actor, CancellationToken ct = default);
    Task<DoctorDto> UpdateAsync(string idOrCode, DoctorUpsertDto dto, AuthUserDto actor, CancellationToken ct = default);
    Task<DoctorDto> UpdateWorkingHoursAsync(string idOrCode, DoctorWorkingHoursUpdateDto dto, AuthUserDto actor, CancellationToken ct = default);
    Task<DoctorLeave> AddLeaveAsync(string idOrCode, DoctorLeaveCreateDto dto, AuthUserDto actor, CancellationToken ct = default);
    Task DeleteOrDeactivateAsync(string idOrCode, AuthUserDto actor, CancellationToken ct = default);
}

public interface IStaffService
{
    Task<List<StaffDto>> GetAllAsync(AuthUserDto actor, string? query, string? department, string? designation, string? status, CancellationToken ct = default);
    Task<StaffDto> GetByIdAsync(string idOrCode, AuthUserDto actor, CancellationToken ct = default);
    Task<StaffDto> CreateAsync(StaffUpsertDto dto, AuthUserDto actor, CancellationToken ct = default);
    Task<StaffDto> UpdateAsync(string idOrCode, StaffUpsertDto dto, AuthUserDto actor, CancellationToken ct = default);
    Task DeleteOrDeactivateAsync(string idOrCode, AuthUserDto actor, CancellationToken ct = default);
}

public interface IAppointmentService
{
    Task<List<AppointmentDto>> GetAllAsync(AuthUserDto actor, string? department, string? status, CancellationToken ct = default);
    Task<AppointmentDto> GetByIdAsync(string idOrCode, AuthUserDto actor, CancellationToken ct = default);
    Task<List<AppointmentDto>> GetByPatientAsync(string patientIdOrCode, AuthUserDto actor, CancellationToken ct = default);
    Task<List<AppointmentDto>> GetByDoctorAsync(string doctorIdOrCode, AuthUserDto actor, CancellationToken ct = default);
    Task<DoctorAvailabilityResponseDto> CheckAvailableSlotsAsync(string doctorIdOrName, string? date, CancellationToken ct = default);
    Task<AppointmentDto> BookAsync(AppointmentBookDto dto, AuthUserDto actor, CancellationToken ct = default);
    Task<AppointmentDto> UpdateAsync(string idOrCode, AppointmentBookDto dto, AuthUserDto actor, CancellationToken ct = default);
    Task<AppointmentDto> CancelAsync(string idOrCode, AuthUserDto actor, CancellationToken ct = default);
}

public interface IAdmissionService
{
    Task<List<AdmissionDto>> GetAllAsync(AuthUserDto actor, string? category, CancellationToken ct = default);
    Task<AdmissionDto> GetByIdAsync(string idOrCode, AuthUserDto actor, CancellationToken ct = default);
    Task<AdmissionDto> AdmitAsync(AdmissionUpsertDto dto, AuthUserDto actor, CancellationToken ct = default);
    Task<AdmissionDto> UpdateAsync(string idOrCode, AdmissionUpsertDto dto, AuthUserDto actor, CancellationToken ct = default);
    Task<AdmissionDto> DischargeAsync(string idOrCode, DischargeDto dto, AuthUserDto actor, CancellationToken ct = default);
}

public interface IBillingService
{
    Task<List<InvoiceDto>> GetAllInvoicesAsync(AuthUserDto actor, CancellationToken ct = default);
    Task<List<InvoiceDto>> GetPendingInvoicesAsync(AuthUserDto actor, CancellationToken ct = default);
    Task<InvoiceDto> GetInvoiceByIdAsync(string idOrCode, AuthUserDto actor, CancellationToken ct = default);
    Task<InvoiceDto> CreateInvoiceAsync(InvoiceUpsertDto dto, AuthUserDto actor, CancellationToken ct = default);
    Task<InvoiceDto> UpdateInvoiceAsync(string idOrCode, InvoiceUpsertDto dto, AuthUserDto actor, CancellationToken ct = default);
    Task CancelOrDeleteInvoiceAsync(string idOrCode, AuthUserDto actor, CancellationToken ct = default);
    Task<List<PaymentDto>> GetPaymentsAsync(AuthUserDto actor, string? invoiceIdOrCode = null, CancellationToken ct = default);
    Task<PaymentDto> RecordPaymentAsync(string invoiceIdOrCode, RecordPaymentDto dto, AuthUserDto actor, CancellationToken ct = default);
}

public interface IPharmacyService
{
    Task<List<MedicineDto>> GetAllAsync(AuthUserDto actor, CancellationToken ct = default);
    Task<List<MedicineDto>> GetLowStockAsync(AuthUserDto actor, CancellationToken ct = default);
    Task<List<MedicineDto>> GetExpiringAsync(AuthUserDto actor, int daysAhead = 180, CancellationToken ct = default);
    Task<MedicineDto> AddAsync(MedicineUpsertDto dto, AuthUserDto actor, CancellationToken ct = default);
    Task<MedicineDto> UpdateAsync(string idOrCode, MedicineUpsertDto dto, AuthUserDto actor, CancellationToken ct = default);
    Task<MedicineDto> AdjustStockAsync(string idOrCode, StockAdjustmentDto dto, AuthUserDto actor, CancellationToken ct = default);
    Task DeleteAsync(string idOrCode, AuthUserDto actor, CancellationToken ct = default);
}

public interface ILaboratoryService
{
    Task<List<LaboratoryRequestDto>> GetAllRequestsAsync(AuthUserDto actor, CancellationToken ct = default);
    Task<List<LaboratoryRequestDto>> GetPatientReportsAsync(string patientIdOrCode, AuthUserDto actor, CancellationToken ct = default);
    Task<LaboratoryRequestDto> CreateRequestAsync(LaboratoryRequestCreateDto dto, AuthUserDto actor, CancellationToken ct = default);
    Task<LaboratoryRequestDto> UpdateRequestAsync(string idOrCode, LaboratoryRequestCreateDto dto, AuthUserDto actor, CancellationToken ct = default);
    Task<LaboratoryRequestDto> UpdateStatusAsync(string idOrCode, string status, AuthUserDto actor, CancellationToken ct = default);
    Task<LaboratoryRequestDto> AddReportAsync(string idOrCode, LabReportUploadDto dto, AuthUserDto actor, CancellationToken ct = default);
}

public interface IReportService
{
    Task<ReportsSummaryDto> GetSummaryAsync(AuthUserDto actor, string? fromDate, string? toDate, CancellationToken ct = default);
    Task<List<PatientDto>> GetPatientReportAsync(AuthUserDto actor, string? fromDate, string? toDate, CancellationToken ct = default);
    Task<List<DoctorDto>> GetDoctorReportAsync(AuthUserDto actor, CancellationToken ct = default);
    Task<List<AppointmentDto>> GetAppointmentReportAsync(AuthUserDto actor, string? fromDate, string? toDate, CancellationToken ct = default);
    Task<List<AdmissionDto>> GetAdmissionReportAsync(AuthUserDto actor, string? fromDate, string? toDate, CancellationToken ct = default);
    Task<List<InvoiceDto>> GetRevenueReportAsync(AuthUserDto actor, string? fromDate, string? toDate, CancellationToken ct = default);
    Task<List<MedicineDto>> GetPharmacyReportAsync(AuthUserDto actor, CancellationToken ct = default);
    Task<List<LaboratoryRequestDto>> GetLaboratoryReportAsync(AuthUserDto actor, string? fromDate, string? toDate, CancellationToken ct = default);
}

public interface INotificationService
{
    Task<List<NotificationDto>> GetForUserAsync(AuthUserDto actor, bool unreadOnly = false, CancellationToken ct = default);
    Task<NotificationDto> CreateAsync(CreateNotificationDto dto, CancellationToken ct = default);
    Task MarkAsReadAsync(string id, AuthUserDto actor, CancellationToken ct = default);
    Task MarkAllAsReadAsync(AuthUserDto actor, CancellationToken ct = default);
}

public interface ISettingsService
{
    Task<HospitalBrandingDto> GetPublicBrandingAsync(CancellationToken ct = default);
    Task<HospitalSettingsDto> GetSettingsAsync(AuthUserDto actor, CancellationToken ct = default);
    Task<HospitalSettingsDto> UpdateSettingsAsync(HospitalSettingsDto dto, AuthUserDto actor, CancellationToken ct = default);
}
