using MediReach.API.Extensions;
using MediReach.Business.DTOs;
using MediReach.Business.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace MediReach.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Administrator,Manager,Billing")]
public class BillingController : ControllerBase
{
    private readonly IBillingService _billing;

    public BillingController(IBillingService billing)
    {
        _billing = billing;
    }

    [HttpGet("invoices")]
    public async Task<ActionResult<List<InvoiceDto>>> GetAllInvoices(CancellationToken ct)
        => Ok(await _billing.GetAllInvoicesAsync(User.ToAuthUser(), ct));

    [HttpGet("invoices/pending")]
    public async Task<ActionResult<List<InvoiceDto>>> GetPendingInvoices(CancellationToken ct)
        => Ok(await _billing.GetPendingInvoicesAsync(User.ToAuthUser(), ct));

    [HttpGet("invoices/{id}")]
    public async Task<ActionResult<InvoiceDto>> GetInvoiceById(string id, CancellationToken ct)
        => Ok(await _billing.GetInvoiceByIdAsync(id, User.ToAuthUser(), ct));

    [HttpPost("invoices")]
    public async Task<ActionResult<InvoiceDto>> CreateInvoice([FromBody] InvoiceUpsertDto dto, CancellationToken ct)
    {
        var inv = await _billing.CreateInvoiceAsync(dto, User.ToAuthUser(), ct);
        return CreatedAtAction(nameof(GetInvoiceById), new { id = inv.Invoice }, inv);
    }

    [HttpPut("invoices/{id}")]
    public async Task<ActionResult<InvoiceDto>> UpdateInvoice(string id, [FromBody] InvoiceUpsertDto dto, CancellationToken ct)
        => Ok(await _billing.UpdateInvoiceAsync(id, dto, User.ToAuthUser(), ct));

    [HttpDelete("invoices/{id}")]
    public async Task<ActionResult<ApiMessageResponse>> DeleteOrCancelInvoice(string id, CancellationToken ct)
    {
        await _billing.CancelOrDeleteInvoiceAsync(id, User.ToAuthUser(), ct);
        return Ok(new ApiMessageResponse { Ok = true, Message = $"Invoice {id} cancelled." });
    }

    [HttpGet("payments")]
    public async Task<ActionResult<List<PaymentDto>>> GetPayments([FromQuery] string? invoiceId, CancellationToken ct)
        => Ok(await _billing.GetPaymentsAsync(User.ToAuthUser(), invoiceId, ct));

    [HttpPost("invoices/{id}/payments")]
    public async Task<ActionResult<PaymentDto>> RecordPayment(string id, [FromBody] RecordPaymentDto dto, CancellationToken ct)
        => Ok(await _billing.RecordPaymentAsync(id, dto, User.ToAuthUser(), ct));
}
