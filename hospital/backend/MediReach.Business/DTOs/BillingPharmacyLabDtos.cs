namespace MediReach.Business.DTOs;

public class InvoiceDto
{
    public string ObjectId { get; set; } = string.Empty;
    public string Invoice { get; set; } = string.Empty; // INV-1041
    public string PatientId { get; set; } = string.Empty;
    public string Patient { get; set; } = string.Empty;
    public string Date { get; set; } = string.Empty;
    public string DueDate { get; set; } = string.Empty;
    public string Service { get; set; } = string.Empty;
    public decimal ConsultationCharge { get; set; }
    public decimal RoomCharge { get; set; }
    public decimal MedicineCharge { get; set; }
    public decimal LabCharge { get; set; }
    public decimal OtherCharge { get; set; }
    public decimal TaxPercent { get; set; }
    public decimal TaxAmount { get; set; }
    public decimal Discount { get; set; }
    public decimal Total { get; set; }
    public decimal Insurance { get; set; } // PaidAmount
    public decimal Balance { get; set; }
    public string Currency { get; set; } = "INR";
    public string Status { get; set; } = "Pending";
}

public class InvoiceUpsertDto
{
    public string? Invoice { get; set; }
    public string? PatientId { get; set; }
    public string? Patient { get; set; }
    public string? Date { get; set; }
    public string? DueDate { get; set; }
    public string Service { get; set; } = string.Empty;
    public decimal ConsultationCharge { get; set; }
    public decimal RoomCharge { get; set; }
    public decimal MedicineCharge { get; set; }
    public decimal LabCharge { get; set; }
    public decimal OtherCharge { get; set; }
    public decimal TaxPercent { get; set; }
    public decimal Discount { get; set; }
    public decimal Insurance { get; set; }
    public string Status { get; set; } = "Pending";
}

public class PaymentDto
{
    public string ObjectId { get; set; } = string.Empty;
    public string Id { get; set; } = string.Empty;
    public string InvoiceId { get; set; } = string.Empty;
    public string Invoice { get; set; } = string.Empty;
    public string PatientId { get; set; } = string.Empty;
    public string Patient { get; set; } = string.Empty;
    public decimal Amount { get; set; }
    public string Currency { get; set; } = "INR";
    public string PaymentMethod { get; set; } = "UPI";
    public string ReferenceNumber { get; set; } = string.Empty;
    public string Notes { get; set; } = string.Empty;
    public DateTime PaidAtUtc { get; set; }
}

public class RecordPaymentDto
{
    public decimal Amount { get; set; }
    public string PaymentMethod { get; set; } = "UPI";
    public string? ReferenceNumber { get; set; }
    public string? Notes { get; set; }
}

public class MedicineDto
{
    public string ObjectId { get; set; } = string.Empty;
    public string Id { get; set; } = string.Empty; // MED-01
    public string Name { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public string BatchNumber { get; set; } = string.Empty;
    public int Stock { get; set; }
    public int Reorder { get; set; }
    public string Expiry { get; set; } = string.Empty;
    public string Supplier { get; set; } = string.Empty;
    public decimal Price { get; set; }
    public string Currency { get; set; } = "INR";
    public string Status { get; set; } = "Active";
}

public class MedicineUpsertDto
{
    public string? Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public string? BatchNumber { get; set; }
    public int Stock { get; set; }
    public int Reorder { get; set; } = 100;
    public string Expiry { get; set; } = string.Empty;
    public string? Supplier { get; set; }
    public decimal Price { get; set; }
}

public class StockAdjustmentDto
{
    public int Stock { get; set; }
    public int? Reorder { get; set; }
}

public class LaboratoryRequestDto
{
    public string ObjectId { get; set; } = string.Empty;
    public string Id { get; set; } = string.Empty; // LAB-501
    public string PatientId { get; set; } = string.Empty;
    public string Patient { get; set; } = string.Empty;
    public string DoctorId { get; set; } = string.Empty;
    public string OrderedBy { get; set; } = string.Empty;
    public string Test { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public string Date { get; set; } = string.Empty;
    public string SampleDate { get; set; } = string.Empty;
    public string Priority { get; set; } = "Routine";
    public string Status { get; set; } = "Pending";
    public string Result { get; set; } = "-";
    public string ReportFile { get; set; } = string.Empty;
    public string Notes { get; set; } = string.Empty;
}

public class LaboratoryRequestCreateDto
{
    public string? Id { get; set; }
    public string? PatientId { get; set; }
    public string? Patient { get; set; }
    public string? DoctorId { get; set; }
    public string? OrderedBy { get; set; }
    public string Test { get; set; } = string.Empty;
    public string Category { get; set; } = "Biochemistry";
    public string? Date { get; set; }
    public string? SampleDate { get; set; }
    public string Priority { get; set; } = "Routine";
    public string Status { get; set; } = "Pending";
    public string? Result { get; set; }
    public string? ReportFile { get; set; }
    public string? Notes { get; set; }
}

public class LabStatusUpdateDto
{
    public string Status { get; set; } = "Pending";
}

public class LabReportUploadDto
{
    public string Result { get; set; } = string.Empty;
    public string? ReportFile { get; set; }
    public string? ReportFileContent { get; set; }
    public string? Notes { get; set; }
}
