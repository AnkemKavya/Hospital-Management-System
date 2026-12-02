using MediReach.API.Extensions;
using MediReach.Business.DTOs;
using MediReach.Business.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace MediReach.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Administrator,Manager,HR")]
public class StaffController : ControllerBase
{
    private readonly IStaffService _staff;

    public StaffController(IStaffService staff)
    {
        _staff = staff;
    }

    [HttpGet]
    public async Task<ActionResult<List<StaffDto>>> GetAll(
        [FromQuery] string? query,
        [FromQuery] string? department,
        [FromQuery] string? designation,
        [FromQuery] string? status,
        CancellationToken ct)
        => Ok(await _staff.GetAllAsync(User.ToAuthUser(), query, department, designation, status, ct));

    [HttpGet("{id}")]
    public async Task<ActionResult<StaffDto>> GetById(string id, CancellationToken ct)
        => Ok(await _staff.GetByIdAsync(id, User.ToAuthUser(), ct));

    [HttpPost]
    public async Task<ActionResult<StaffDto>> Create([FromBody] StaffUpsertDto dto, CancellationToken ct)
    {
        var created = await _staff.CreateAsync(dto, User.ToAuthUser(), ct);
        return CreatedAtAction(nameof(GetById), new { id = created.Id }, created);
    }

    [HttpPut("{id}")]
    public async Task<ActionResult<StaffDto>> Update(string id, [FromBody] StaffUpsertDto dto, CancellationToken ct)
        => Ok(await _staff.UpdateAsync(id, dto, User.ToAuthUser(), ct));

    [HttpDelete("{id}")]
    [Authorize(Roles = "Administrator,HR")]
    public async Task<ActionResult<ApiMessageResponse>> Delete(string id, CancellationToken ct)
    {
        await _staff.DeleteOrDeactivateAsync(id, User.ToAuthUser(), ct);
        return Ok(new ApiMessageResponse { Ok = true, Message = "Staff member deactivated." });
    }
}
