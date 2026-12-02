using MediReach.Business.DTOs;
using MediReach.Data.Interfaces;
using MediReach.Models.Entities;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace MediReach.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class DepartmentsController : ControllerBase
{
    private readonly IDepartmentRepository _departments;

    public DepartmentsController(IDepartmentRepository departments)
    {
        _departments = departments;
    }

    [HttpGet]
    public async Task<ActionResult<List<DepartmentDto>>> GetAll(CancellationToken ct)
    {
        var list = await _departments.FindAsync(d => d.IsActive, ct);
        return Ok(list.OrderBy(d => d.Code).Select(d => new DepartmentDto
        {
            ObjectId = d.Id,
            Code = d.Code,
            Name = d.Name,
            Category = d.Category,
            Description = d.Description
        }).ToList());
    }

    [HttpPost]
    [Authorize(Roles = "Administrator,Manager")]
    public async Task<ActionResult<DepartmentDto>> Create([FromBody] DepartmentDto dto, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(dto.Name))
            throw new ValidationException("Department Name is required.");

        var all = await _departments.GetAllAsync(ct);
        var entity = new Department
        {
            Code = string.IsNullOrWhiteSpace(dto.Code) ? $"DEP-{(all.Count + 1):00}" : dto.Code.Trim(),
            Name = dto.Name.Trim(),
            Category = string.IsNullOrWhiteSpace(dto.Category) ? "Clinical" : dto.Category.Trim(),
            Description = dto.Description ?? string.Empty
        };
        await _departments.CreateAsync(entity, ct);
        return Ok(new DepartmentDto
        {
            ObjectId = entity.Id,
            Code = entity.Code,
            Name = entity.Name,
            Category = entity.Category,
            Description = entity.Description
        });
    }
}
