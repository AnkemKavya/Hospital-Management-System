using MediReach.API.Extensions;
using MediReach.Business.DTOs;
using MediReach.Business.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace MediReach.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Administrator,Manager,Billing,Pharmacy")]
public class ReportsController : ControllerBase
{
    private readonly IReportService _reports;

    public ReportsController(IReportService reports)
    {
        _reports = reports;
    }

    [HttpGet("summary")]
    public async Task<ActionResult<ReportsSummaryDto>> GetSummary([FromQuery] string? fromDate, [FromQuery] string? toDate, CancellationToken ct)
        => Ok(await _reports.GetSummaryAsync(User.ToAuthUser(), fromDate, toDate, ct));

    [HttpGet("patients")]
    [Authorize(Roles = "Administrator,Manager")]
    public async Task<ActionResult<List<PatientDto>>> GetPatients([FromQuery] string? fromDate, [FromQuery] string? toDate, CancellationToken ct)
        => Ok(await _reports.GetPatientReportAsync(User.ToAuthUser(), fromDate, toDate, ct));

    [HttpGet("doctors")]
    [Authorize(Roles = "Administrator,Manager")]
    public async Task<ActionResult<List<DoctorDto>>> GetDoctors(CancellationToken ct)
        => Ok(await _reports.GetDoctorReportAsync(User.ToAuthUser(), ct));

    [HttpGet("appointments")]
    [Authorize(Roles = "Administrator,Manager")]
    public async Task<ActionResult<List<AppointmentDto>>> GetAppointments([FromQuery] string? fromDate, [FromQuery] string? toDate, CancellationToken ct)
        => Ok(await _reports.GetAppointmentReportAsync(User.ToAuthUser(), fromDate, toDate, ct));

    [HttpGet("admissions")]
    [Authorize(Roles = "Administrator,Manager")]
    public async Task<ActionResult<List<AdmissionDto>>> GetAdmissions([FromQuery] string? fromDate, [FromQuery] string? toDate, CancellationToken ct)
        => Ok(await _reports.GetAdmissionReportAsync(User.ToAuthUser(), fromDate, toDate, ct));

    [HttpGet("revenue")]
    [Authorize(Roles = "Administrator,Manager,Billing")]
    public async Task<ActionResult<List<InvoiceDto>>> GetRevenue([FromQuery] string? fromDate, [FromQuery] string? toDate, CancellationToken ct)
        => Ok(await _reports.GetRevenueReportAsync(User.ToAuthUser(), fromDate, toDate, ct));

    [HttpGet("pharmacy")]
    [Authorize(Roles = "Administrator,Manager,Pharmacy")]
    public async Task<ActionResult<List<MedicineDto>>> GetPharmacy(CancellationToken ct)
        => Ok(await _reports.GetPharmacyReportAsync(User.ToAuthUser(), ct));

    [HttpGet("laboratory")]
    [Authorize(Roles = "Administrator,Manager")]
    public async Task<ActionResult<List<LaboratoryRequestDto>>> GetLaboratory([FromQuery] string? fromDate, [FromQuery] string? toDate, CancellationToken ct)
        => Ok(await _reports.GetLaboratoryReportAsync(User.ToAuthUser(), fromDate, toDate, ct));
}
