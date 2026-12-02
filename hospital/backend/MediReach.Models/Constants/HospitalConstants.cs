namespace MediReach.Models.Constants;

public static class CollectionNames
{
    public const string Users = "Users";
    public const string Patients = "Patients";
    public const string Doctors = "Doctors";
    public const string Staff = "Staff";
    public const string Departments = "Departments";
    public const string Appointments = "Appointments";
    public const string Admissions = "Admissions";
    public const string Invoices = "Invoices";
    public const string Payments = "Payments";
    public const string Medicines = "Medicines";
    public const string LaboratoryRequests = "LaboratoryRequests";
    public const string LaboratoryReports = "LaboratoryReports";
    public const string Prescriptions = "Prescriptions";
    public const string Notifications = "Notifications";
    public const string DoctorSchedules = "DoctorSchedules";
    public const string DoctorLeaves = "DoctorLeaves";
    public const string HospitalSettings = "HospitalSettings";
}

public static class HospitalConstants
{
    public const string CurrencyCode = "INR";
    public const string CurrencySymbol = "₹";

    public static readonly string[] AdmissionCategories =
    {
        "General Ward",
        "Women Ward",
        "Men Ward",
        "Pediatric Ward",
        "Special Room",
        "Private Room",
        "ICU",
        "Emergency Ward",
        "Other"
    };

    public static readonly string[] LabStatuses =
    {
        "Pending",
        "Sample Collected",
        "Processing",
        "Completed"
    };

    public static readonly string[] DefaultTimeSlots =
    {
        "09:00 AM", "09:30 AM", "10:00 AM", "10:30 AM",
        "11:00 AM", "11:30 AM", "02:00 PM", "02:30 PM",
        "03:00 PM", "03:30 PM", "04:00 PM"
    };

    public static readonly Dictionary<string, string[]> StaffCategories = new()
    {
        ["Administration"] = new[] { "Hospital Administrator", "Administrative Officer", "Office Staff" },
        ["Reception"] = new[] { "Receptionist", "Front Desk Executive" },
        ["Nursing"] = new[] { "Ward Nurse", "Nursing Assistant", "Head Nurse" },
        ["Hospital Operations"] = new[] { "Cleaner", "Housekeeping Staff", "Ward Assistant", "Maintenance Staff" },
        ["Human Resources"] = new[] { "HR Manager", "HR Executive" },
        ["Finance"] = new[] { "Billing Staff", "Accountant", "Cashier" },
        ["Other Departments"] = new[] { "Pharmacy Staff", "Laboratory Staff", "Security Staff", "Other Non-Doctor Employee" }
    };
}
