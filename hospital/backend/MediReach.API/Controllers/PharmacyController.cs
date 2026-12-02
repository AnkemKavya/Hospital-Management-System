using MediReach.API.Extensions;
using MediReach.Business.DTOs;
using MediReach.Business.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace MediReach.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Administrator,Manager,Pharmacy,Doctor")]
public class PharmacyController : ControllerBase
{
    private readonly IPharmacyService _pharmacy;

    public PharmacyController(IPharmacyService pharmacy)
    {
        _pharmacy = pharmacy;
    }

    [HttpGet("medicines")]
    public async Task<ActionResult<List<MedicineDto>>> GetAll(CancellationToken ct)
        => Ok(await _pharmacy.GetAllAsync(User.ToAuthUser(), ct));

    [HttpGet("medicines/low-stock")]
    [Authorize(Roles = "Administrator,Manager,Pharmacy")]
    public async Task<ActionResult<List<MedicineDto>>> GetLowStock(CancellationToken ct)
        => Ok(await _pharmacy.GetLowStockAsync(User.ToAuthUser(), ct));

    [HttpGet("medicines/expiring")]
    [Authorize(Roles = "Administrator,Manager,Pharmacy")]
    public async Task<ActionResult<List<MedicineDto>>> GetExpiring([FromQuery] int days = 180, CancellationToken ct = default)
        => Ok(await _pharmacy.GetExpiringAsync(User.ToAuthUser(), days, ct));

    [HttpPost("medicines")]
    [Authorize(Roles = "Administrator,Manager,Pharmacy")]
    public async Task<ActionResult<MedicineDto>> Add([FromBody] MedicineUpsertDto dto, CancellationToken ct)
        => Ok(await _pharmacy.AddAsync(dto, User.ToAuthUser(), ct));

    [HttpPut("medicines/{id}")]
    [Authorize(Roles = "Administrator,Manager,Pharmacy")]
    public async Task<ActionResult<MedicineDto>> Update(string id, [FromBody] MedicineUpsertDto dto, CancellationToken ct)
        => Ok(await _pharmacy.UpdateAsync(id, dto, User.ToAuthUser(), ct));

    [HttpPatch("medicines/{id}/stock")]
    [Authorize(Roles = "Administrator,Manager,Pharmacy")]
    public async Task<ActionResult<MedicineDto>> UpdateStock(string id, [FromBody] StockAdjustmentDto dto, CancellationToken ct)
        => Ok(await _pharmacy.AdjustStockAsync(id, dto, User.ToAuthUser(), ct));

    [HttpDelete("medicines/{id}")]
    [Authorize(Roles = "Administrator")]
    public async Task<ActionResult<ApiMessageResponse>> Delete(string id, CancellationToken ct)
    {
        await _pharmacy.DeleteAsync(id, User.ToAuthUser(), ct);
        return Ok(new ApiMessageResponse { Ok = true, Message = "Medicine deleted." });
    }
}
