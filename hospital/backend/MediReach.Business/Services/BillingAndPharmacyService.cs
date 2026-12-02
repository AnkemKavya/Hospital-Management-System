using MediReach.Business.DTOs;
using MediReach.Business.Interfaces;
using MediReach.Business.Validators;
using MediReach.Data.Interfaces;
using MediReach.Models.Constants;
using MediReach.Models.Entities;

namespace MediReach.Business.Services;

public class BillingService : IBillingService
{
    private readonly IInvoiceRepository _invoices;
    private readonly IPaymentRepository _payments;
    private readonly IPatientRepository _patients;
    private readonly INotificationRepository _notifications;

    public BillingService(
        IInvoiceRepository invoices,
        IPaymentRepository payments,
        IPatientRepository patients,
        INotificationRepository notifications)
    {
        _invoices = invoices;
        _payments = payments;
        _patients = patients;
        _notifications = notifications;
    }

    public async Task<List<InvoiceDto>> GetAllInvoicesAsync(AuthUserDto actor, CancellationToken ct = default)
    {
        if (!RolePermissionsProvider.GetPermissions(actor.Role).CanAccessBilling)
            throw new ForbiddenException("Access to billing and financial records is restricted.");

        var list = await _invoices.GetAllAsync(ct);
        return await MapInvoicesAsync(list, ct);
    }

    public async Task<List<InvoiceDto>> GetPendingInvoicesAsync(AuthUserDto actor, CancellationToken ct = default)
    {
        if (!RolePermissionsProvider.GetPermissions(actor.Role).CanAccessBilling)
            throw new ForbiddenException("Access to billing records is restricted.");

        var list = await _invoices.GetPendingInvoicesAsync(ct);
        return await MapInvoicesAsync(list, ct);
    }

    public async Task<InvoiceDto> GetInvoiceByIdAsync(string idOrCode, AuthUserDto actor, CancellationToken ct = default)
    {
        if (!RolePermissionsProvider.GetPermissions(actor.Role).CanAccessBilling)
            throw new ForbiddenException("Access to billing records is restricted.");

        var inv = await _invoices.GetByCodeOrIdAsync(idOrCode, ct) ?? throw new NotFoundException("Invoice not found.");
        return (await MapInvoicesAsync(new List<Invoice> { inv }, ct))[0];
    }

    public async Task<InvoiceDto> CreateInvoiceAsync(InvoiceUpsertDto dto, AuthUserDto actor, CancellationToken ct = default)
    {
        if (!RolePermissionsProvider.GetPermissions(actor.Role).CanCreateInvoices)
            throw new ForbiddenException("Permission denied to create invoices.");

        var pat = (!string.IsNullOrWhiteSpace(dto.PatientId) ? await _patients.GetByCodeOrIdAsync(dto.PatientId, ct) : null)
                  ?? (!string.IsNullOrWhiteSpace(dto.Patient) ? await _patients.GetByNameAsync(dto.Patient, ct) : null)
                  ?? throw new NotFoundException("Valid patient is required for billing.");

        var subtotal = Math.Max(0m, dto.ConsultationCharge) + Math.Max(0m, dto.RoomCharge)
                       + Math.Max(0m, dto.MedicineCharge) + Math.Max(0m, dto.LabCharge) + Math.Max(0m, dto.OtherCharge);
        var taxRate = Math.Max(0m, dto.TaxPercent);
        var taxAmount = Math.Round(subtotal * taxRate / 100m, 2);
        var discount = Math.Max(0m, dto.Discount);
        var total = Math.Max(0m, subtotal + taxAmount - discount);
        if (total <= 0m) throw new ValidationException("Total invoice amount must be greater than ₹0.");

        var paid = dto.Status == "Paid" ? total : Math.Min(total, Math.Max(0m, dto.Insurance));
        var balance = Math.Max(0m, total - paid);
        var status = balance == 0m ? "Paid" : (paid > 0m ? "Partial" : "Pending");

        var all = await _invoices.GetAllAsync(ct);
        var code = !string.IsNullOrWhiteSpace(dto.Invoice) ? dto.Invoice.Trim() : InputValidator.NextCode(all, i => i.InvoiceCode, "INV-", 1041, 4);

        var inv = new Invoice
        {
            InvoiceCode = code,
            PatientId = pat.Id,
            InvoiceDate = InputValidator.FormatDisplayDate(dto.Date ?? "2026-09-11"),
            DueDate = InputValidator.FormatDisplayDate(dto.DueDate ?? "2026-09-25"),
            Service = string.IsNullOrWhiteSpace(dto.Service) ? "Hospital Services" : dto.Service.Trim(),
            ConsultationCharge = Math.Max(0m, dto.ConsultationCharge),
            RoomCharge = Math.Max(0m, dto.RoomCharge),
            MedicineCharge = Math.Max(0m, dto.MedicineCharge),
            LabCharge = Math.Max(0m, dto.LabCharge),
            OtherCharge = Math.Max(0m, dto.OtherCharge),
            TaxPercent = taxRate,
            TaxAmount = taxAmount,
            Discount = discount,
            TotalAmount = total,
            PaidAmount = paid,
            BalanceAmount = balance,
            Currency = HospitalConstants.CurrencyCode,
            Status = status
        };
        await _invoices.CreateAsync(inv, ct);

        if (paid > 0m)
        {
            var payAll = await _payments.GetAllAsync(ct);
            await _payments.CreateAsync(new Payment
            {
                PaymentCode = InputValidator.NextCode(payAll, p => p.PaymentCode, "PAY-", 1001, 4),
                InvoiceId = inv.Id,
                InvoiceCode = inv.InvoiceCode,
                PatientId = pat.Id,
                Amount = paid,
                PaymentMethod = "UPI",
                ReferenceNumber = $"TXN-{DateTimeOffset.UtcNow.ToUnixTimeSeconds()}",
                RecordedByUserId = actor.UserId
            }, ct);
        }

        await _notifications.CreateAsync(new Notification
        {
            Title = "New Invoice Created",
            Description = $"Invoice {inv.InvoiceCode} for {pat.Name} — ₹{total:N0} ({status})",
            Page = "Billing",
            Severity = status == "Pending" ? "warning" : "info",
            TargetRoles = new() { "Administrator", "Manager", "Billing" }
        }, ct);

        return (await MapInvoicesAsync(new List<Invoice> { inv }, ct))[0];
    }

    public async Task<InvoiceDto> UpdateInvoiceAsync(string idOrCode, InvoiceUpsertDto dto, AuthUserDto actor, CancellationToken ct = default)
    {
        if (!RolePermissionsProvider.GetPermissions(actor.Role).CanEditInvoices)
            throw new ForbiddenException("Permission denied to edit invoices.");

        var inv = await _invoices.GetByCodeOrIdAsync(idOrCode, ct) ?? throw new NotFoundException("Invoice not found.");

        var subtotal = Math.Max(0m, dto.ConsultationCharge) + Math.Max(0m, dto.RoomCharge)
                       + Math.Max(0m, dto.MedicineCharge) + Math.Max(0m, dto.LabCharge) + Math.Max(0m, dto.OtherCharge);
        var taxRate = Math.Max(0m, dto.TaxPercent);
        var taxAmount = Math.Round(subtotal * taxRate / 100m, 2);
        var discount = Math.Max(0m, dto.Discount);
        var total = Math.Max(0m, subtotal + taxAmount - discount);
        if (total <= 0m) throw new ValidationException("Total invoice amount must be greater than ₹0.");

        var paid = dto.Status == "Paid" ? total : Math.Min(total, Math.Max(0m, dto.Insurance));
        var balance = Math.Max(0m, total - paid);
        var status = dto.Status == "Cancelled" ? "Cancelled" : (balance == 0m ? "Paid" : (paid > 0m ? "Partial" : "Pending"));

        inv.Service = string.IsNullOrWhiteSpace(dto.Service) ? inv.Service : dto.Service.Trim();
        if (!string.IsNullOrWhiteSpace(dto.Date)) inv.InvoiceDate = InputValidator.FormatDisplayDate(dto.Date);
        if (!string.IsNullOrWhiteSpace(dto.DueDate)) inv.DueDate = InputValidator.FormatDisplayDate(dto.DueDate);
        inv.ConsultationCharge = Math.Max(0m, dto.ConsultationCharge);
        inv.RoomCharge = Math.Max(0m, dto.RoomCharge);
        inv.MedicineCharge = Math.Max(0m, dto.MedicineCharge);
        inv.LabCharge = Math.Max(0m, dto.LabCharge);
        inv.OtherCharge = Math.Max(0m, dto.OtherCharge);
        inv.TaxPercent = taxRate;
        inv.TaxAmount = taxAmount;
        inv.Discount = discount;
        inv.TotalAmount = total;
        inv.PaidAmount = paid;
        inv.BalanceAmount = balance;
        inv.Status = status;

        await _invoices.ReplaceAsync(inv.Id, inv, ct);
        return (await MapInvoicesAsync(new List<Invoice> { inv }, ct))[0];
    }

    public async Task CancelOrDeleteInvoiceAsync(string idOrCode, AuthUserDto actor, CancellationToken ct = default)
    {
        if (!RolePermissionsProvider.GetPermissions(actor.Role).CanEditInvoices)
            throw new ForbiddenException("Permission denied.");

        var inv = await _invoices.GetByCodeOrIdAsync(idOrCode, ct) ?? throw new NotFoundException("Invoice not found.");
        inv.Status = "Cancelled";
        inv.BalanceAmount = 0m;
        await _invoices.ReplaceAsync(inv.Id, inv, ct);
    }

    public async Task<List<PaymentDto>> GetPaymentsAsync(AuthUserDto actor, string? invoiceIdOrCode = null, CancellationToken ct = default)
    {
        if (!RolePermissionsProvider.GetPermissions(actor.Role).CanAccessBilling)
            throw new ForbiddenException("Access to payment history is restricted.");

        var list = string.IsNullOrWhiteSpace(invoiceIdOrCode)
            ? await _payments.GetAllAsync(ct)
            : await _payments.GetByInvoiceIdAsync(invoiceIdOrCode, ct);

        var patients = (await _patients.GetAllAsync(ct)).ToDictionary(p => p.Id, p => p.Name);
        return list.OrderByDescending(p => p.PaidAtUtc).Select(p => new PaymentDto
        {
            ObjectId = p.Id,
            Id = p.PaymentCode,
            InvoiceId = p.InvoiceId,
            Invoice = p.InvoiceCode,
            PatientId = p.PatientId,
            Patient = patients.GetValueOrDefault(p.PatientId, "Patient"),
            Amount = p.Amount,
            Currency = p.Currency,
            PaymentMethod = p.PaymentMethod,
            ReferenceNumber = p.ReferenceNumber,
            Notes = p.Notes,
            PaidAtUtc = p.PaidAtUtc
        }).ToList();
    }

    public async Task<PaymentDto> RecordPaymentAsync(string invoiceIdOrCode, RecordPaymentDto dto, AuthUserDto actor, CancellationToken ct = default)
    {
        if (!RolePermissionsProvider.GetPermissions(actor.Role).CanEditInvoices)
            throw new ForbiddenException("Permission denied to record payments.");

        if (dto.Amount <= 0m) throw new ValidationException("Payment amount must be greater than ₹0.");
        var inv = await _invoices.GetByCodeOrIdAsync(invoiceIdOrCode, ct) ?? throw new NotFoundException("Invoice not found.");
        if (inv.Status == "Cancelled") throw new ValidationException("Cannot record payment for a cancelled invoice.");
        if (dto.Amount > inv.BalanceAmount)
            throw new ValidationException($"Payment amount ₹{dto.Amount} exceeds remaining balance ₹{inv.BalanceAmount}.");

        var payAll = await _payments.GetAllAsync(ct);
        var payment = new Payment
        {
            PaymentCode = InputValidator.NextCode(payAll, p => p.PaymentCode, "PAY-", 1001, 4),
            InvoiceId = inv.Id,
            InvoiceCode = inv.InvoiceCode,
            PatientId = inv.PatientId,
            Amount = dto.Amount,
            Currency = HospitalConstants.CurrencyCode,
            PaymentMethod = string.IsNullOrWhiteSpace(dto.PaymentMethod) ? "UPI" : dto.PaymentMethod.Trim(),
            ReferenceNumber = string.IsNullOrWhiteSpace(dto.ReferenceNumber) ? $"TXN-{DateTimeOffset.UtcNow.ToUnixTimeSeconds()}" : dto.ReferenceNumber.Trim(),
            Notes = (dto.Notes ?? "").Trim(),
            RecordedByUserId = actor.UserId,
            PaidAtUtc = DateTime.UtcNow
        };
        await _payments.CreateAsync(payment, ct);

        inv.PaidAmount += dto.Amount;
        inv.BalanceAmount = Math.Max(0m, inv.TotalAmount - inv.PaidAmount);
        inv.Status = inv.BalanceAmount == 0m ? "Paid" : "Partial";
        await _invoices.ReplaceAsync(inv.Id, inv, ct);

        var pat = await _patients.GetByIdAsync(inv.PatientId, ct);
        return new PaymentDto
        {
            ObjectId = payment.Id,
            Id = payment.PaymentCode,
            InvoiceId = payment.InvoiceId,
            Invoice = payment.InvoiceCode,
            PatientId = payment.PatientId,
            Patient = pat?.Name ?? "Patient",
            Amount = payment.Amount,
            Currency = payment.Currency,
            PaymentMethod = payment.PaymentMethod,
            ReferenceNumber = payment.ReferenceNumber,
            Notes = payment.Notes,
            PaidAtUtc = payment.PaidAtUtc
        };
    }

    private async Task<List<InvoiceDto>> MapInvoicesAsync(List<Invoice> list, CancellationToken ct)
    {
        var patients = (await _patients.GetAllAsync(ct)).ToDictionary(p => p.Id, p => p.Name);
        return list.OrderByDescending(i => i.CreatedAtUtc).Select(inv => new InvoiceDto
        {
            ObjectId = inv.Id,
            Invoice = inv.InvoiceCode,
            PatientId = inv.PatientId,
            Patient = patients.GetValueOrDefault(inv.PatientId, "Patient"),
            Date = inv.InvoiceDate,
            DueDate = inv.DueDate,
            Service = inv.Service,
            ConsultationCharge = inv.ConsultationCharge,
            RoomCharge = inv.RoomCharge,
            MedicineCharge = inv.MedicineCharge,
            LabCharge = inv.LabCharge,
            OtherCharge = inv.OtherCharge,
            TaxPercent = inv.TaxPercent,
            TaxAmount = inv.TaxAmount,
            Discount = inv.Discount,
            Total = inv.TotalAmount,
            Insurance = inv.PaidAmount,
            Balance = inv.BalanceAmount,
            Currency = inv.Currency,
            Status = inv.Status
        }).ToList();
    }
}

public class PharmacyService : IPharmacyService
{
    private readonly IMedicineRepository _medicines;
    private readonly INotificationRepository _notifications;

    public PharmacyService(IMedicineRepository medicines, INotificationRepository notifications)
    {
        _medicines = medicines;
        _notifications = notifications;
    }

    public async Task<List<MedicineDto>> GetAllAsync(AuthUserDto actor, CancellationToken ct = default)
    {
        var perms = RolePermissionsProvider.GetPermissions(actor.Role);
        if (!perms.Pages.Contains("Pharmacy") && !perms.CanPrescribe)
            throw new ForbiddenException("Access to pharmacy inventory is restricted.");

        var list = await _medicines.GetAllAsync(ct);
        return list.OrderBy(m => m.MedicineCode).Select(MapMedicine).ToList();
    }

    public async Task<List<MedicineDto>> GetLowStockAsync(AuthUserDto actor, CancellationToken ct = default)
    {
        if (!RolePermissionsProvider.GetPermissions(actor.Role).Pages.Contains("Pharmacy"))
            throw new ForbiddenException("Access to pharmacy inventory is restricted.");
        return (await _medicines.GetLowStockAsync(ct)).Select(MapMedicine).ToList();
    }

    public async Task<List<MedicineDto>> GetExpiringAsync(AuthUserDto actor, int daysAhead = 180, CancellationToken ct = default)
    {
        if (!RolePermissionsProvider.GetPermissions(actor.Role).Pages.Contains("Pharmacy"))
            throw new ForbiddenException("Access to pharmacy inventory is restricted.");

        var all = await _medicines.GetAllAsync(ct);
        var cutoff = new DateTime(2026, 9, 12).AddDays(daysAhead);
        return all.Where(m =>
        {
            var dt = InputValidator.TryParseDate(m.ExpiryDate);
            return dt.HasValue && dt.Value <= cutoff;
        }).Select(MapMedicine).ToList();
    }

    public async Task<MedicineDto> AddAsync(MedicineUpsertDto dto, AuthUserDto actor, CancellationToken ct = default)
    {
        if (!RolePermissionsProvider.GetPermissions(actor.Role).CanManagePharmacy)
            throw new ForbiddenException("Only Pharmacy staff, Managers, or Administrators can add medicines.");

        InputValidator.ValidateRequired(dto.Name, "Drug Name");
        InputValidator.ValidateRequired(dto.Category, "Category");
        if (dto.Price <= 0m) throw new ValidationException("Unit price must be greater than ₹0.");
        if (dto.Stock < 0) throw new ValidationException("Stock cannot be negative.");

        var all = await _medicines.GetAllAsync(ct);
        var code = !string.IsNullOrWhiteSpace(dto.Id) ? dto.Id.Trim() : InputValidator.NextCode(all, m => m.MedicineCode, "MED-", 1, 2);

        var med = new Medicine
        {
            MedicineCode = code,
            Name = dto.Name.Trim(),
            Category = dto.Category.Trim(),
            BatchNumber = string.IsNullOrWhiteSpace(dto.BatchNumber) ? $"BCH-{DateTime.UtcNow:yyMMdd}" : dto.BatchNumber.Trim(),
            Stock = dto.Stock,
            ReorderLevel = Math.Max(0, dto.Reorder),
            ExpiryDate = dto.Expiry.Trim(),
            Supplier = string.IsNullOrWhiteSpace(dto.Supplier) ? "PharmaCorp" : dto.Supplier.Trim(),
            UnitPrice = dto.Price,
            Currency = HospitalConstants.CurrencyCode,
            Status = dto.Stock <= dto.Reorder ? "Low Stock" : "Active"
        };
        await _medicines.CreateAsync(med, ct);

        await _notifications.CreateAsync(new Notification
        {
            Title = "Pharmacy Inventory Updated",
            Description = $"{med.Name} added ({med.Stock} units at ₹{med.UnitPrice:F2})",
            Page = "Pharmacy",
            Severity = med.Stock <= med.ReorderLevel ? "warning" : "info",
            TargetRoles = new() { "Administrator", "Manager", "Pharmacy" }
        }, ct);

        return MapMedicine(med);
    }

    public async Task<MedicineDto> UpdateAsync(string idOrCode, MedicineUpsertDto dto, AuthUserDto actor, CancellationToken ct = default)
    {
        if (!RolePermissionsProvider.GetPermissions(actor.Role).CanManagePharmacy)
            throw new ForbiddenException("Permission denied.");

        var med = await _medicines.GetByCodeOrIdAsync(idOrCode, ct) ?? throw new NotFoundException("Medicine not found.");
        if (!string.IsNullOrWhiteSpace(dto.Name)) med.Name = dto.Name.Trim();
        if (!string.IsNullOrWhiteSpace(dto.Category)) med.Category = dto.Category.Trim();
        if (!string.IsNullOrWhiteSpace(dto.BatchNumber)) med.BatchNumber = dto.BatchNumber.Trim();
        med.Stock = Math.Max(0, dto.Stock);
        med.ReorderLevel = Math.Max(0, dto.Reorder);
        if (!string.IsNullOrWhiteSpace(dto.Expiry)) med.ExpiryDate = dto.Expiry.Trim();
        if (!string.IsNullOrWhiteSpace(dto.Supplier)) med.Supplier = dto.Supplier.Trim();
        if (dto.Price > 0m) med.UnitPrice = dto.Price;
        med.Status = med.Stock <= med.ReorderLevel ? "Low Stock" : "Active";

        await _medicines.ReplaceAsync(med.Id, med, ct);
        return MapMedicine(med);
    }

    public async Task<MedicineDto> AdjustStockAsync(string idOrCode, StockAdjustmentDto dto, AuthUserDto actor, CancellationToken ct = default)
    {
        if (!RolePermissionsProvider.GetPermissions(actor.Role).CanManagePharmacy)
            throw new ForbiddenException("Permission denied.");

        var med = await _medicines.GetByCodeOrIdAsync(idOrCode, ct) ?? throw new NotFoundException("Medicine not found.");
        if (dto.Stock < 0) throw new ValidationException("Stock cannot be negative.");
        med.Stock = dto.Stock;
        if (dto.Reorder.HasValue) med.ReorderLevel = Math.Max(0, dto.Reorder.Value);
        med.Status = med.Stock <= med.ReorderLevel ? "Low Stock" : "Active";

        await _medicines.ReplaceAsync(med.Id, med, ct);
        return MapMedicine(med);
    }

    public async Task DeleteAsync(string idOrCode, AuthUserDto actor, CancellationToken ct = default)
    {
        if (!RolePermissionsProvider.GetPermissions(actor.Role).CanDeletePharmacy)
            throw new ForbiddenException("Only Administrators can delete medicines from catalog.");

        var med = await _medicines.GetByCodeOrIdAsync(idOrCode, ct) ?? throw new NotFoundException("Medicine not found.");
        await _medicines.DeleteAsync(med.Id, ct);
    }

    private static MedicineDto MapMedicine(Medicine m) => new()
    {
        ObjectId = m.Id,
        Id = m.MedicineCode,
        Name = m.Name,
        Category = m.Category,
        BatchNumber = m.BatchNumber,
        Stock = m.Stock,
        Reorder = m.ReorderLevel,
        Expiry = InputValidator.FormatDisplayDate(m.ExpiryDate),
        Supplier = m.Supplier,
        Price = m.UnitPrice,
        Currency = m.Currency,
        Status = m.Stock <= m.ReorderLevel ? "Low Stock" : "Active"
    };
}
