using MediReach.API.Extensions;
using MediReach.Business.DTOs;
using MediReach.Business.Interfaces;
using MediReach.Models.Entities;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace MediReach.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Administrator,Manager,Doctor,Receptionist,Nursing,Billing,Laboratory")]
public class PatientsController : ControllerBase
{
    private readonly IPatientService _patients;

    public PatientsController(IPatientService patients)
    {
        _patients = patients;
    }

    [HttpGet]
    public async Task<ActionResult<List<PatientDto>>> GetAll([FromQuery] string? query, [FromQuery] string? status, CancellationToken ct)
        => Ok(await _patients.GetAllAsync(User.ToAuthUser(), query, status, ct));

    [HttpGet("{id}")]
    public async Task<ActionResult<PatientDto>> GetById(string id, CancellationToken ct)
        => Ok(await _patients.GetByIdAsync(id, User.ToAuthUser(), ct));

    [HttpGet("{id}/profile")]
    public async Task<ActionResult<PatientProfileDto>> GetCompleteProfile(string id, CancellationToken ct)
        => Ok(await _patients.GetCompleteProfileAsync(id, User.ToAuthUser(), ct));

    [HttpPost]
    [Authorize(Roles = "Administrator,Manager,Receptionist")]
    public async Task<ActionResult<PatientDto>> Create([FromBody] PatientUpsertDto dto, CancellationToken ct)
    {
        var created = await _patients.CreateAsync(dto, User.ToAuthUser(), ct);
        return CreatedAtAction(nameof(GetById), new { id = created.Id }, created);
    }

    [HttpPut("{id}")]
    [Authorize(Roles = "Administrator,Manager,Receptionist")]
    public async Task<ActionResult<PatientDto>> Update(string id, [FromBody] PatientUpsertDto dto, CancellationToken ct)
        => Ok(await _patients.UpdateAsync(id, dto, User.ToAuthUser(), ct));

    [HttpDelete("{id}")]
    [Authorize(Roles = "Administrator")]
    public async Task<ActionResult<ApiMessageResponse>> Delete(string id, CancellationToken ct)
    {
        await _patients.DeleteOrDeactivateAsync(id, User.ToAuthUser(), ct);
        return Ok(new ApiMessageResponse { Ok = true, Message = "Patient record deactivated." });
    }

    [HttpPost("{id}/medical-history")]
    [Authorize(Roles = "Administrator,Doctor")]
    public async Task<ActionResult<MedicalHistoryEntry>> AddMedicalHistory(string id, [FromBody] MedicalHistoryCreateDto dto, CancellationToken ct)
        => Ok(await _patients.AddMedicalHistoryAsync(id, dto, User.ToAuthUser(), ct));

    [HttpPost("{id}/vitals")]
    [Authorize(Roles = "Administrator,Manager,Doctor,Nursing")]
    public async Task<ActionResult<VitalRecord>> AddVitals(string id, [FromBody] VitalCreateDto dto, CancellationToken ct)
        => Ok(await _patients.AddVitalRecordAsync(id, dto, User.ToAuthUser(), ct));

    [HttpPost("{id}/documents")]
    [Authorize(Roles = "Administrator,Manager,Doctor,Receptionist,Nursing")]
    public async Task<ActionResult<PatientDocumentRecord>> AddDocument(string id, [FromBody] PatientDocumentCreateDto dto, CancellationToken ct)
        => Ok(await _patients.AddDocumentAsync(id, dto, User.ToAuthUser(), ct));

    [HttpGet("prescriptions")]
    [Authorize(Roles = "Administrator,Manager,Doctor,Nursing")]
    public async Task<ActionResult<List<PrescriptionDto>>> GetPrescriptions(CancellationToken ct)
        => Ok(await _patients.GetPrescriptionsAsync(User.ToAuthUser(), ct));

    [HttpPost("prescriptions")]
    [Authorize(Roles = "Administrator,Doctor")]
    public async Task<ActionResult<PrescriptionDto>> AddPrescription([FromBody] PrescriptionCreateDto dto, CancellationToken ct)
        => Ok(await _patients.AddPrescriptionAsync(dto, User.ToAuthUser(), ct));
}
