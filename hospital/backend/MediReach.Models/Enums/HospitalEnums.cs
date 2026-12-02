namespace MediReach.Models.Enums;

public enum LabStatus
{
    Pending,
    SampleCollected,
    Processing,
    Completed
}

public enum AppointmentStatus
{
    Scheduled,
    Confirmed,
    InProgress,
    Completed,
    Cancelled
}

public enum PaymentStatus
{
    Pending,
    Partial,
    Paid,
    Cancelled
}
