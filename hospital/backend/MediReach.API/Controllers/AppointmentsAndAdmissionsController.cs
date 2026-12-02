using MediReach.API.Extensions;
using MediReach.Business.DTOs;
using MediReach.Business.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace MediReach.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Administrator,Manager,Doctor,Receptionist")]
public class AppointmentsController : ControllerBase
{
    private readonly IAppointmentService _appointments;

    public AppointmentsController(IAppointmentService appointments)
    {
        _appointments = appointments;
    }

    [HttpGet]
    public async Task<ActionResult<List<AppointmentDto>>> GetAll([FromQuery] string? department, [FromQuery] string? status, CancellationToken ct)
        => Ok(await _appointments.GetAllAsync(User.ToAuthUser(), department, status, ct));

    [HttpGet("{id}")]
    public async Task<ActionResult<AppointmentDto>> GetById(string id, CancellationToken ct)
        => Ok(await _appointments.GetByIdAsync(id, User.ToAuthUser(), ct));

    [HttpGet("patient/{patientId}")]
    public async Task<ActionResult<List<AppointmentDto>>> GetByPatient(string patientId, CancellationToken ct)
        => Ok(await _appointments.GetByPatientAsync(patientId, User.ToAuthUser(), ct));

    [HttpGet("doctor/{doctorId}")]
    public async Task<ActionResult<List<AppointmentDto>>> GetByDoctor(string doctorId, CancellationToken ct)
        => Ok(await _appointments.GetByDoctorAsync(doctorId, User.ToAuthUser(), ct));

    [HttpGet("slots")]
    public async Task<ActionResult<DoctorAvailabilityResponseDto>> CheckAvailableSlots([FromQuery] string doctorId, [FromQuery] string? date, CancellationToken ct)
        => Ok(await _appointments.CheckAvailableSlotsAsync(doctorId, date, ct));

    [HttpPost]
    public async Task<ActionResult<AppointmentDto>> Book([FromBody] AppointmentBookDto dto, CancellationToken ct)
    {
        var booked = await _appointments.BookAsync(dto, User.ToAuthUser(), ct);
        return CreatedAtAction(nameof(GetById), new { id = booked.Id }, booked);
    }

    [HttpPut("{id}")]
    public async Task<ActionResult<AppointmentDto>> Update(string id, [FromBody] AppointmentBookDto dto, CancellationToken ct)
        => Ok(await _appointments.UpdateAsync(id, dto, User.ToAuthUser(), ct));

    [HttpPost("{id}/cancel")]
    public async Task<ActionResult<AppointmentDto>> Cancel(string id, CancellationToken ct)
        => Ok(await _appointments.CancelAsync(id, User.ToAuthUser(), ct));

    [HttpDelete("{id}")]
    public async Task<ActionResult<AppointmentDto>> Delete(string id, CancellationToken ct)
        => Ok(await _appointments.CancelAsync(id, User.ToAuthUser(), ct));
}

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Administrator,Manager,Doctor,Receptionist,Nursing")]
public class AdmissionsController : ControllerBase
{
    private readonly IAdmissionService _admissions;

    public AdmissionsController(IAdmissionService admissions)
    {
        _admissions = admissions;
    }

    [HttpGet]
    public async Task<ActionResult<List<AdmissionDto>>> GetAll([FromQuery] string? category, CancellationToken ct)
        => Ok(await _admissions.GetAllAsync(User.ToAuthUser(), category, ct));

    [HttpGet("{id}")]
    public async Task<ActionResult<AdmissionDto>> GetById(string id, CancellationToken ct)
        => Ok(await _admissions.GetByIdAsync(id, User.ToAuthUser(), ct));

    [HttpPost]
    [Authorize(Roles = "Administrator,Manager,Receptionist,Nursing")]
    public async Task<ActionResult<AdmissionDto>> Admit([FromBody] AdmissionUpsertDto dto, CancellationToken ct)
    {
        var created = await _admissions.AdmitAsync(dto, User.ToAuthUser(), ct);
        return CreatedAtAction(nameof(GetById), new { id = created.Id }, created);
    }

    [HttpPut("{id}")]
    [Authorize(Roles = "Administrator,Manager,Receptionist,Nursing")]
    public async Task<ActionResult<AdmissionDto>> Update(string id, [FromBody] AdmissionUpsertDto dto, CancellationToken ct)
        => Ok(await _admissions.UpdateAsync(id, dto, User.ToAuthUser(), ct));

    [HttpPost("{id}/discharge")]
    [Authorize(Roles = "Administrator,Manager,Receptionist,Nursing")]
    public async Task<ActionResult<AdmissionDto>> Discharge(string id, [FromBody] DischargeDto dto, CancellationToken ct)
        => Ok(await _admissions.DischargeAsync(id, dto, User.ToAuthUser(), ct));
}
