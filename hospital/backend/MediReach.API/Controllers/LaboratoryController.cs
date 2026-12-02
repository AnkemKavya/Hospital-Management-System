using MediReach.API.Extensions;
using MediReach.Business.DTOs;
using MediReach.Business.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace MediReach.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Administrator,Manager,Laboratory,Doctor")]
public class LaboratoryController : ControllerBase
{
    private readonly ILaboratoryService _laboratory;

    public LaboratoryController(ILaboratoryService laboratory)
    {
        _laboratory = laboratory;
    }

    [HttpGet("requests")]
    public async Task<ActionResult<List<LaboratoryRequestDto>>> GetAllRequests(CancellationToken ct)
        => Ok(await _laboratory.GetAllRequestsAsync(User.ToAuthUser(), ct));

    [HttpGet("patients/{patientId}/reports")]
    public async Task<ActionResult<List<LaboratoryRequestDto>>> GetPatientReports(string patientId, CancellationToken ct)
        => Ok(await _laboratory.GetPatientReportsAsync(patientId, User.ToAuthUser(), ct));

    [HttpPost("requests")]
    public async Task<ActionResult<LaboratoryRequestDto>> CreateRequest([FromBody] LaboratoryRequestCreateDto dto, CancellationToken ct)
        => Ok(await _laboratory.CreateRequestAsync(dto, User.ToAuthUser(), ct));

    [HttpPut("requests/{id}")]
    [Authorize(Roles = "Administrator,Manager,Laboratory")]
    public async Task<ActionResult<LaboratoryRequestDto>> UpdateRequest(string id, [FromBody] LaboratoryRequestCreateDto dto, CancellationToken ct)
        => Ok(await _laboratory.UpdateRequestAsync(id, dto, User.ToAuthUser(), ct));

    [HttpPatch("requests/{id}/status")]
    [Authorize(Roles = "Administrator,Manager,Laboratory")]
    public async Task<ActionResult<LaboratoryRequestDto>> UpdateStatus(string id, [FromBody] LabStatusUpdateDto dto, CancellationToken ct)
        => Ok(await _laboratory.UpdateStatusAsync(id, dto.Status, User.ToAuthUser(), ct));

    [HttpPost("requests/{id}/report")]
    [Authorize(Roles = "Administrator,Manager,Laboratory")]
    public async Task<ActionResult<LaboratoryRequestDto>> AddReport(string id, [FromBody] LabReportUploadDto dto, CancellationToken ct)
        => Ok(await _laboratory.AddReportAsync(id, dto, User.ToAuthUser(), ct));
}
