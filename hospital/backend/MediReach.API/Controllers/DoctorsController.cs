using MediReach.API.Extensions;
using MediReach.Business.DTOs;
using MediReach.Business.Interfaces;
using MediReach.Models.Entities;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace MediReach.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Administrator,Manager,Doctor,Receptionist,HR,Nursing")]
public class DoctorsController : ControllerBase
{
    private readonly IDoctorService _doctors;

    public DoctorsController(IDoctorService doctors)
    {
        _doctors = doctors;
    }

    [HttpGet]
    public async Task<ActionResult<List<DoctorDto>>> GetAll([FromQuery] string? department, CancellationToken ct)
        => Ok(await _doctors.GetAllAsync(department, ct));

    [HttpGet("{id}")]
    public async Task<ActionResult<DoctorDto>> GetById(string id, CancellationToken ct)
        => Ok(await _doctors.GetByIdAsync(id, ct));

    [HttpGet("{id}/availability")]
    public async Task<ActionResult<DoctorAvailabilityResponseDto>> GetAvailability(string id, [FromQuery] string? date, CancellationToken ct)
        => Ok(await _doctors.GetAvailabilityAsync(id, date, ct));

    [HttpGet("{id}/appointments")]
    [Authorize(Roles = "Administrator,Manager,Doctor,Receptionist")]
    public async Task<ActionResult<List<AppointmentDto>>> GetAppointments(string id, CancellationToken ct)
        => Ok(await _doctors.GetDoctorAppointmentsAsync(id, User.ToAuthUser(), ct));

    [HttpPost]
    [Authorize(Roles = "Administrator,Manager")]
    public async Task<ActionResult<DoctorDto>> Create([FromBody] DoctorUpsertDto dto, CancellationToken ct)
    {
        var doc = await _doctors.CreateAsync(dto, User.ToAuthUser(), ct);
        return CreatedAtAction(nameof(GetById), new { id = doc.Id }, doc);
    }

    [HttpPut("{id}")]
    [Authorize(Roles = "Administrator,Manager")]
    public async Task<ActionResult<DoctorDto>> Update(string id, [FromBody] DoctorUpsertDto dto, CancellationToken ct)
        => Ok(await _doctors.UpdateAsync(id, dto, User.ToAuthUser(), ct));

    [HttpPut("{id}/working-hours")]
    [Authorize(Roles = "Administrator,Manager")]
    public async Task<ActionResult<DoctorDto>> UpdateWorkingHours(string id, [FromBody] DoctorWorkingHoursUpdateDto dto, CancellationToken ct)
        => Ok(await _doctors.UpdateWorkingHoursAsync(id, dto, User.ToAuthUser(), ct));

    [HttpPost("{id}/leaves")]
    [Authorize(Roles = "Administrator,Manager")]
    public async Task<ActionResult<DoctorLeave>> AddLeave(string id, [FromBody] DoctorLeaveCreateDto dto, CancellationToken ct)
        => Ok(await _doctors.AddLeaveAsync(id, dto, User.ToAuthUser(), ct));

    [HttpDelete("{id}")]
    [Authorize(Roles = "Administrator")]
    public async Task<ActionResult<ApiMessageResponse>> Delete(string id, CancellationToken ct)
    {
        await _doctors.DeleteOrDeactivateAsync(id, User.ToAuthUser(), ct);
        return Ok(new ApiMessageResponse { Ok = true, Message = "Doctor deactivated." });
    }
}
