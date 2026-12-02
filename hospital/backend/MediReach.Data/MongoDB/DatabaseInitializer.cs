using MediReach.Data.MongoDB;
using MediReach.Models.Constants;
using MediReach.Models.Entities;
using MongoDB.Driver;

namespace MediReach.Data.MongoDB;

public static class DatabaseInitializer
{
    public static async Task InitializeAndSeedAsync(
        MongoDbContext ctx,
        Func<string, string> hashPassword,
        CancellationToken ct = default)
    {
        await EnsureIndexesAsync(ctx, ct);
        await SeedInitialDataAsync(ctx, hashPassword, ct);
    }

    private static async Task EnsureIndexesAsync(MongoDbContext ctx, CancellationToken ct)
    {
        var usersCol = ctx.GetCollection<User>(CollectionNames.Users);
        await usersCol.Indexes.CreateOneAsync(
            new CreateIndexModel<User>(
                Builders<User>.IndexKeys.Ascending(u => u.Email),
                new CreateIndexOptions { Unique = true, Name = "ux_users_email" }
            ),
            cancellationToken: ct
        );

        // Concurrency-safe partial unique index preventing double-booking on active slots
        var aptCol = ctx.GetCollection<Appointment>(CollectionNames.Appointments);
        var slotKeys = Builders<Appointment>.IndexKeys
            .Ascending(a => a.DoctorId)
            .Ascending(a => a.AppointmentDate)
            .Ascending(a => a.TimeSlot);
        var activeStatusFilter = Builders<Appointment>.Filter.In(
            a => a.Status,
            new[] { "Confirmed", "Scheduled", "In Progress", "Completed" }
        );
        await aptCol.Indexes.CreateOneAsync(
            new CreateIndexModel<Appointment>(
                slotKeys,
                new CreateIndexOptions<Appointment>
                {
                    Unique = true,
                    Name = "ux_appointments_doctor_date_slot_active",
                    PartialFilterExpression = activeStatusFilter
                }
            ),
            cancellationToken: ct
        );
    }

    private static async Task SeedInitialDataAsync(
        MongoDbContext ctx,
        Func<string, string> hashPassword,
        CancellationToken ct)
    {
        var deptCol = ctx.GetCollection<Department>(CollectionNames.Departments);
        if (await deptCol.CountDocumentsAsync(_ => true, cancellationToken: ct) == 0)
        {
            var deptNames = new[]
            {
                "General Medicine", "Cardiology", "Neurology", "Orthopedics",
                "Pediatrics", "Gynecology", "Dermatology", "ENT",
                "Ophthalmology", "General Surgery", "Emergency", "Oncology"
            };
            var depts = deptNames.Select((n, idx) => new Department
            {
                Code = $"DEP-{(idx + 1):00}",
                Name = n,
                Category = "Clinical",
                Description = $"{n} clinical department"
            }).ToList();
            await deptCol.InsertManyAsync(depts, cancellationToken: ct);
        }

        var departments = await deptCol.Find(_ => true).ToListAsync(ct);
        string? FindDeptId(string name) => departments.FirstOrDefault(d => d.Name == name)?.Id;

        var docCol = ctx.GetCollection<Doctor>(CollectionNames.Doctors);
        if (await docCol.CountDocumentsAsync(_ => true, cancellationToken: ct) == 0)
        {
            var docs = new List<Doctor>
            {
                new() { DoctorCode = "DOC-001", Initials = "CW", Name = "Dr. Chen Wei", Specialty = "Cardiology", DepartmentId = FindDeptId("Cardiology"), DepartmentName = "Cardiology", Status = "Available", WorkingDays = "Mon-Sat", WorkingHours = "09:00 AM - 05:00 PM", LeaveStatus = "Active", Phone = "+91 98801 44200", Email = "chen.wei@medixhospital.in", Room = "OPD-201", Experience = "12 yrs" },
                new() { DoctorCode = "DOC-002", Initials = "PN", Name = "Dr. Priya Nair", Specialty = "Internal Medicine", DepartmentId = FindDeptId("General Medicine"), DepartmentName = "General Medicine", Status = "Available", WorkingDays = "Mon-Sat", WorkingHours = "09:00 AM - 04:30 PM", LeaveStatus = "Active", Phone = "+91 98801 44319", Email = "priya.nair@medixhospital.in", Room = "OPD-202", Experience = "8 yrs" },
                new() { DoctorCode = "DOC-003", Initials = "JO", Name = "Dr. James Osei", Specialty = "Neurology", DepartmentId = FindDeptId("Neurology"), DepartmentName = "Neurology", Status = "Available", WorkingDays = "Tue-Sat", WorkingHours = "09:30 AM - 05:30 PM", LeaveStatus = "Active", Phone = "+91 98801 44438", Email = "james.osei@medixhospital.in", Room = "OPD-203", Experience = "15 yrs" },
                new() { DoctorCode = "DOC-004", Initials = "FA", Name = "Dr. Fatima Al-Rashid", Specialty = "Orthopedics", DepartmentId = FindDeptId("Orthopedics"), DepartmentName = "Orthopedics", Status = "On Leave", WorkingDays = "Mon-Fri", WorkingHours = "09:00 AM - 04:00 PM", LeaveStatus = "On Leave", LeaveNote = "Medical Conference (Sep 11 - Sep 15)", Phone = "+91 98801 44557", Email = "fatima.rashid@medixhospital.in", Room = "OPD-204", Experience = "10 yrs" },
                new() { DoctorCode = "DOC-005", Initials = "YT", Name = "Dr. Yuki Tanaka", Specialty = "Pediatrics", DepartmentId = FindDeptId("Pediatrics"), DepartmentName = "Pediatrics", Status = "Available", WorkingDays = "Mon-Fri", WorkingHours = "09:00 AM - 05:00 PM", LeaveStatus = "Active", Phone = "+91 98801 44676", Email = "yuki.tanaka@medixhospital.in", Room = "OPD-205", Experience = "6 yrs" },
                new() { DoctorCode = "DOC-006", Initials = "AM", Name = "Dr. Andre Moreau", Specialty = "Oncology", DepartmentId = FindDeptId("Oncology"), DepartmentName = "Oncology", Status = "Available", WorkingDays = "Wed-Sun", WorkingHours = "10:00 AM - 06:00 PM", LeaveStatus = "Active", Phone = "+91 98801 44795", Email = "andre.moreau@medixhospital.in", Room = "OPD-206", Experience = "20 yrs" },
            };
            await docCol.InsertManyAsync(docs, cancellationToken: ct);
        }

        var doctors = await docCol.Find(_ => true).ToListAsync(ct);
        string DocId(string name) => doctors.First(d => d.Name == name).Id;

        var schedCol = ctx.GetCollection<DoctorSchedule>(CollectionNames.DoctorSchedules);
        if (await schedCol.CountDocumentsAsync(_ => true, cancellationToken: ct) == 0)
        {
            var schedules = doctors.Select(d => new DoctorSchedule
            {
                DoctorId = d.Id,
                WorkingDaysLabel = d.WorkingDays,
                WorkingDays = ExpandDays(d.WorkingDays),
                WorkingHours = d.WorkingHours,
                SlotDurationMinutes = 30,
                TimeSlots = HospitalConstants.DefaultTimeSlots.ToList()
            }).ToList();
            await schedCol.InsertManyAsync(schedules, cancellationToken: ct);
        }

        var leaveCol = ctx.GetCollection<DoctorLeave>(CollectionNames.DoctorLeaves);
        if (await leaveCol.CountDocumentsAsync(_ => true, cancellationToken: ct) == 0)
        {
            var fatima = doctors.FirstOrDefault(d => d.Name == "Dr. Fatima Al-Rashid");
            if (fatima != null)
            {
                await leaveCol.InsertOneAsync(new DoctorLeave
                {
                    DoctorId = fatima.Id,
                    StartDate = "2026-09-11",
                    EndDate = "2026-09-15",
                    Reason = "Medical Conference (Sep 11 - Sep 15)",
                    Status = "Active"
                }, cancellationToken: ct);
            }
        }

        var staffCol = ctx.GetCollection<Staff>(CollectionNames.Staff);
        if (await staffCol.CountDocumentsAsync(_ => true, cancellationToken: ct) == 0)
        {
            var staffList = new List<Staff>
            {
                new() { StaffCode = "STF-001", Initials = "AD", Name = "Ananya Deshmukh", Department = "Reception", Designation = "Receptionist", Phone = "+91 98451 11201", Email = "ananya.d@medixhospital.in", JoiningDate = "Mar 12, 2024", EmploymentStatus = "Active", LoginStatus = "Active", RoleKey = "Receptionist" },
                new() { StaffCode = "STF-002", Initials = "KM", Name = "Kavitha Menon", Department = "Nursing", Designation = "Head Nurse", AssignedWard = "General Ward", Phone = "+91 98451 11202", Email = "kavitha.m@medixhospital.in", JoiningDate = "Jan 08, 2023", EmploymentStatus = "Active", LoginStatus = "Active", RoleKey = "Nursing" },
                new() { StaffCode = "STF-003", Initials = "RR", Name = "Raghavendra Rao", Department = "Other Departments", Designation = "Laboratory Staff", Phone = "+91 98451 11203", Email = "raghav.lab@medixhospital.in", JoiningDate = "Jul 19, 2024", EmploymentStatus = "Active", LoginStatus = "Active", RoleKey = "Laboratory" },
                new() { StaffCode = "STF-004", Initials = "SK", Name = "Sneha Kulkarni", Department = "Finance", Designation = "Billing Staff", Phone = "+91 98451 11204", Email = "sneha.billing@medixhospital.in", JoiningDate = "Nov 02, 2023", EmploymentStatus = "Active", LoginStatus = "Active", RoleKey = "Billing" },
                new() { StaffCode = "STF-005", Initials = "VJ", Name = "Vikram Joshi", Department = "Human Resources", Designation = "HR Manager", Phone = "+91 98451 11205", Email = "vikram.hr@medixhospital.in", JoiningDate = "May 14, 2022", EmploymentStatus = "Active", LoginStatus = "Active", RoleKey = "HR" },
                new() { StaffCode = "STF-006", Initials = "DV", Name = "Deepak Verma", Department = "Other Departments", Designation = "Pharmacy Staff", Phone = "+91 98451 11206", Email = "deepak.pharma@medixhospital.in", JoiningDate = "Feb 20, 2025", EmploymentStatus = "Active", LoginStatus = "Active", RoleKey = "Pharmacy" },
                new() { StaffCode = "STF-007", Initials = "RG", Name = "Ramesh Gowda", Department = "Hospital Operations", Designation = "Cleaner", Phone = "+91 98451 11207", Email = "ramesh.ops@medixhospital.in", JoiningDate = "Aug 05, 2024", EmploymentStatus = "Active", LoginStatus = "Active", RoleKey = "Housekeeping" },
                new() { StaffCode = "STF-008", Initials = "SN", Name = "Suresh Nair", Department = "Other Departments", Designation = "Security Staff", Phone = "+91 98451 11208", Email = "suresh.sec@medixhospital.in", JoiningDate = "Oct 11, 2023", EmploymentStatus = "Active", LoginStatus = "Active", RoleKey = "Security" },
            };
            await staffCol.InsertManyAsync(staffList, cancellationToken: ct);
        }

        var staffAll = await staffCol.Find(_ => true).ToListAsync(ct);

        var usersCol = ctx.GetCollection<User>(CollectionNames.Users);
        if (await usersCol.CountDocumentsAsync(_ => true, cancellationToken: ct) == 0)
        {
            var defaultHash = hashPassword("Medix@2026");
            var accounts = new List<User>
            {
                new()
                {
                    AccountCode = "ACC-ADMIN",
                    Name = "James Dawson",
                    Email = "admin@medixhospital.com",
                    PasswordHash = defaultHash,
                    Role = "Administrator",
                    Department = "Administration",
                    Designation = "Hospital Administrator",
                    LinkedType = "admin",
                    LinkedCode = "ADMIN-001",
                    Status = "Active"
                },
                new()
                {
                    AccountCode = "ACC-MGR",
                    Name = "Priya Deshpande",
                    Email = "manager@medixhospital.com",
                    PasswordHash = defaultHash,
                    Role = "Manager",
                    Department = "Administration",
                    Designation = "Hospital Operations Manager",
                    LinkedType = "manager",
                    LinkedCode = "MGR-001",
                    Status = "Active"
                }
            };
            foreach (var doc in doctors)
            {
                accounts.Add(new User
                {
                    AccountCode = $"ACC-{doc.DoctorCode}",
                    Name = doc.Name,
                    Email = doc.Email,
                    PasswordHash = defaultHash,
                    Role = "Doctor",
                    Department = doc.DepartmentName,
                    Designation = doc.Specialty,
                    LinkedType = "doctor",
                    LinkedEntityId = doc.Id,
                    LinkedCode = doc.DoctorCode,
                    Status = doc.LoginStatus
                });
            }
            foreach (var stf in staffAll)
            {
                accounts.Add(new User
                {
                    AccountCode = $"ACC-{stf.StaffCode}",
                    Name = stf.Name,
                    Email = stf.Email,
                    PasswordHash = defaultHash,
                    Role = stf.RoleKey,
                    Department = stf.Department,
                    Designation = stf.Designation,
                    AssignedWard = stf.AssignedWard,
                    LinkedType = "staff",
                    LinkedEntityId = stf.Id,
                    LinkedCode = stf.StaffCode,
                    Status = stf.LoginStatus
                });
            }
            await usersCol.InsertManyAsync(accounts, cancellationToken: ct);
        }

        var patCol = ctx.GetCollection<Patient>(CollectionNames.Patients);
        if (await patCol.CountDocumentsAsync(_ => true, cancellationToken: ct) == 0)
        {
            var pats = new List<Patient>
            {
                new()
                {
                    PatientCode = "P-001", Initials = "MS", Name = "Margaret Sullivan", Email = "m.sullivan@email.com", Phone = "+91 98201 10410", Address = "18 Residency Road, Bengaluru", Age = 54, Gender = "Female", BloodGroup = "A+", Condition = "Hypertension", AssignedDoctorId = DocId("Dr. Chen Wei"), AssignedDoctorName = "Dr. Chen Wei", AdmittedDate = "Sep 3, 2026", Status = "Active",
                    MedicalHistory = new() { new() { Id = "MH-101", Date = "Sep 3, 2026", DoctorId = DocId("Dr. Chen Wei"), DoctorName = "Dr. Chen Wei", Diagnosis = "Stage 1 Hypertension", Notes = "BP 146/92 mmHg. Advised low-sodium diet and Amlodipine." } },
                    Vitals = new() { new() { Id = "VIT-101", RecordedAt = "Sep 10, 2026 09:00 AM", BloodPressure = "138/86", HeartRate = "76 bpm", Temperature = "98.4 °F", SpO2 = "99%" } },
                    Documents = new() { new() { Id = "DOCU-101", Name = "ecg-baseline-report.pdf", Category = "Cardiology", UploadedAt = "Sep 3, 2026", Size = "240 KB" } }
                },
                new()
                {
                    PatientCode = "P-002", Initials = "RK", Name = "Robert Kauffman", Email = "r.kauffman@email.com", Phone = "+91 98201 10547", Address = "25 Residency Road, Bengaluru", Age = 67, Gender = "Male", BloodGroup = "O-", Condition = "Diabetes Type II", AssignedDoctorId = DocId("Dr. Priya Nair"), AssignedDoctorName = "Dr. Priya Nair", AdmittedDate = "Sep 5, 2026", Status = "Active",
                    MedicalHistory = new() { new() { Id = "MH-102", Date = "Sep 5, 2026", DoctorId = DocId("Dr. Priya Nair"), DoctorName = "Dr. Priya Nair", Diagnosis = "Type II Diabetes Mellitus", Notes = "HbA1c 7.8%. Continue Metformin 500mg BD." } }
                },
                new()
                {
                    PatientCode = "P-003", Initials = "AT", Name = "Aisha Thompson", Email = "a.thompson@email.com", Phone = "+91 98201 10684", Address = "32 Residency Road, Bengaluru", Age = 31, Gender = "Female", BloodGroup = "B+", Condition = "Appendicitis", AssignedDoctorId = DocId("Dr. James Osei"), AssignedDoctorName = "Dr. James Osei", AdmittedDate = "Sep 8, 2026", Status = "Critical",
                    MedicalHistory = new() { new() { Id = "MH-103", Date = "Sep 8, 2026", DoctorId = DocId("Dr. James Osei"), DoctorName = "Dr. James Osei", Diagnosis = "Acute Appendicitis", Notes = "Abdominal tenderness RLQ. Ultrasound in progress." } },
                    Vitals = new() { new() { Id = "VIT-102", RecordedAt = "Sep 10, 2026 10:15 AM", BloodPressure = "112/74", HeartRate = "98 bpm", Temperature = "100.8 °F", SpO2 = "97%" } }
                },
                new() { PatientCode = "P-004", Initials = "DH", Name = "David Hernandez", Email = "d.hernandez@email.com", Phone = "+91 98201 10821", Address = "39 Residency Road, Bengaluru", Age = 45, Gender = "Male", BloodGroup = "AB+", Condition = "Cardiac Arrhythmia", AssignedDoctorId = DocId("Dr. Chen Wei"), AssignedDoctorName = "Dr. Chen Wei", AdmittedDate = "Sep 1, 2026", Status = "Active" },
                new()
                {
                    PatientCode = "P-005", Initials = "EN", Name = "Emily Nakamura", Email = "e.nakamura@email.com", Phone = "+91 98201 10958", Address = "46 Residency Road, Bengaluru", Age = 28, Gender = "Female", BloodGroup = "O+", Condition = "Fractured Tibia", AssignedDoctorId = DocId("Dr. Fatima Al-Rashid"), AssignedDoctorName = "Dr. Fatima Al-Rashid", AdmittedDate = "Aug 28, 2026", Status = "Discharged",
                    Documents = new() { new() { Id = "DOCU-102", Name = "discharge-summary-tibia.pdf", Category = "Discharge Summary", UploadedAt = "Sep 1, 2026", Size = "185 KB" } }
                },
                new() { PatientCode = "P-006", Initials = "CO", Name = "Charles Okonkwo", Email = "c.okonkwo@email.com", Phone = "+91 98201 11095", Address = "53 Residency Road, Bengaluru", Age = 62, Gender = "Male", BloodGroup = "O+", Condition = "Pneumonia", AssignedDoctorId = DocId("Dr. Priya Nair"), AssignedDoctorName = "Dr. Priya Nair", AdmittedDate = "Sep 9, 2026", Status = "Critical" },
                new() { PatientCode = "P-007", Initials = "SL", Name = "Sarah Lindqvist", Email = "s.lindqvist@email.com", Phone = "+91 98201 11232", Address = "60 Residency Road, Bengaluru", Age = 39, Gender = "Female", BloodGroup = "A-", Condition = "Migraine Chronic", AssignedDoctorId = DocId("Dr. James Osei"), AssignedDoctorName = "Dr. James Osei", AdmittedDate = "Sep 6, 2026", Status = "Active" },
            };
            await patCol.InsertManyAsync(pats, cancellationToken: ct);
        }

        var patients = await patCol.Find(_ => true).ToListAsync(ct);
        string PatId(string name) => patients.First(p => p.Name == name).Id;

        var aptCol = ctx.GetCollection<Appointment>(CollectionNames.Appointments);
        if (await aptCol.CountDocumentsAsync(_ => true, cancellationToken: ct) == 0)
        {
            var apts = new List<Appointment>
            {
                new() { AppointmentCode = "APT-201", PatientId = PatId("Margaret Sullivan"), DoctorId = DocId("Dr. Chen Wei"), DepartmentId = FindDeptId("Cardiology"), DepartmentName = "Cardiology", AppointmentDate = "2026-09-12", TimeSlot = "09:30 AM", Type = "Follow-up", Status = "Confirmed" },
                new() { AppointmentCode = "APT-202", PatientId = PatId("Robert Kauffman"), DoctorId = DocId("Dr. Priya Nair"), DepartmentId = FindDeptId("General Medicine"), DepartmentName = "General Medicine", AppointmentDate = "2026-09-12", TimeSlot = "11:00 AM", Type = "Consultation", Status = "Confirmed" },
                new() { AppointmentCode = "APT-203", PatientId = PatId("Aisha Thompson"), DoctorId = DocId("Dr. James Osei"), DepartmentId = FindDeptId("Neurology"), DepartmentName = "Neurology", AppointmentDate = "2026-09-12", TimeSlot = "02:00 PM", Type = "Emergency", Status = "In Progress" },
                new() { AppointmentCode = "APT-204", PatientId = PatId("Emily Nakamura"), DoctorId = DocId("Dr. Yuki Tanaka"), DepartmentId = FindDeptId("Pediatrics"), DepartmentName = "Pediatrics", AppointmentDate = "2026-09-13", TimeSlot = "10:00 AM", Type = "Check-up", Status = "Scheduled" },
                new() { AppointmentCode = "APT-205", PatientId = PatId("David Hernandez"), DoctorId = DocId("Dr. Chen Wei"), DepartmentId = FindDeptId("Cardiology"), DepartmentName = "Cardiology", AppointmentDate = "2026-09-13", TimeSlot = "03:30 PM", Type = "Follow-up", Status = "Scheduled" },
                new() { AppointmentCode = "APT-206", PatientId = PatId("Sarah Lindqvist"), DoctorId = DocId("Dr. James Osei"), DepartmentId = FindDeptId("Neurology"), DepartmentName = "Neurology", AppointmentDate = "2026-09-14", TimeSlot = "09:00 AM", Type = "Consultation", Status = "Scheduled" },
            };
            await aptCol.InsertManyAsync(apts, cancellationToken: ct);
        }

        var admCol = ctx.GetCollection<Admission>(CollectionNames.Admissions);
        if (await admCol.CountDocumentsAsync(_ => true, cancellationToken: ct) == 0)
        {
            var adms = new List<Admission>
            {
                new() { AdmissionCode = "ADM-101", PatientId = PatId("Margaret Sullivan"), DoctorId = DocId("Dr. Chen Wei"), Condition = "Hypertension", Ward = "General", AdmissionCategory = "Women Ward", Department = "Cardiology", Room = "R-201", Bed = "B-10", AdmittedDate = "Sep 3, 2026", Days = 10, Status = "Active" },
                new() { AdmissionCode = "ADM-102", PatientId = PatId("Robert Kauffman"), DoctorId = DocId("Dr. Priya Nair"), Condition = "Diabetes Type II", Ward = "ICU", AdmissionCategory = "ICU", Department = "General Medicine", Room = "R-301", Bed = "B-13", AdmittedDate = "Sep 5, 2026", Days = 3, Status = "Active" },
                new() { AdmissionCode = "ADM-103", PatientId = PatId("Aisha Thompson"), DoctorId = DocId("Dr. James Osei"), Condition = "Appendicitis", Ward = "General", AdmissionCategory = "Emergency Ward", Department = "General Surgery", Room = "R-104", Bed = "B-16", AdmittedDate = "Sep 8, 2026", Days = 5, Status = "Critical" },
                new() { AdmissionCode = "ADM-104", PatientId = PatId("David Hernandez"), DoctorId = DocId("Dr. Chen Wei"), Condition = "Cardiac Arrhythmia", Ward = "General", AdmissionCategory = "Special Room", Department = "Cardiology", Room = "R-402", Bed = "B-19", AdmittedDate = "Sep 1, 2026", Days = 10, Status = "Active" },
                new() { AdmissionCode = "ADM-105", PatientId = PatId("Charles Okonkwo"), DoctorId = DocId("Dr. Priya Nair"), Condition = "Pneumonia", Ward = "General", AdmissionCategory = "Men Ward", Department = "General Medicine", Room = "R-208", Bed = "B-22", AdmittedDate = "Sep 9, 2026", Days = 4, Status = "Critical" },
                new() { AdmissionCode = "ADM-106", PatientId = PatId("Sarah Lindqvist"), DoctorId = DocId("Dr. James Osei"), Condition = "Migraine Chronic", Ward = "ICU", AdmissionCategory = "ICU", Department = "Neurology", Room = "R-302", Bed = "B-25", AdmittedDate = "Sep 6, 2026", Days = 4, Status = "Active" },
            };
            await admCol.InsertManyAsync(adms, cancellationToken: ct);
        }

        var invCol = ctx.GetCollection<Invoice>(CollectionNames.Invoices);
        if (await invCol.CountDocumentsAsync(_ => true, cancellationToken: ct) == 0)
        {
            var invs = new List<Invoice>
            {
                new() { InvoiceCode = "INV-1041", PatientId = PatId("Margaret Sullivan"), InvoiceDate = "Sep 10, 2026", DueDate = "Sep 24, 2026", Service = "Cardiology Consultation", ConsultationCharge = 480m, TotalAmount = 480m, PaidAmount = 380m, BalanceAmount = 100m, Status = "Partial" },
                new() { InvoiceCode = "INV-1042", PatientId = PatId("Robert Kauffman"), InvoiceDate = "Sep 7, 2026", DueDate = "Sep 21, 2026", Service = "Diabetes Management", ConsultationCharge = 320m, TotalAmount = 320m, PaidAmount = 320m, BalanceAmount = 0m, Status = "Paid" },
                new() { InvoiceCode = "INV-1043", PatientId = PatId("Aisha Thompson"), InvoiceDate = "Sep 9, 2026", DueDate = "Sep 23, 2026", Service = "Emergency Surgery", ConsultationCharge = 2400m, RoomCharge = 3000m, MedicineCharge = 1800m, LabCharge = 1200m, TotalAmount = 8400m, PaidAmount = 6000m, BalanceAmount = 2400m, Status = "Pending" },
                new() { InvoiceCode = "INV-1044", PatientId = PatId("Emily Nakamura"), InvoiceDate = "Aug 30, 2026", DueDate = "Sep 13, 2026", Service = "X-Ray + Cast", LabCharge = 400m, ConsultationCharge = 360m, TotalAmount = 760m, PaidAmount = 600m, BalanceAmount = 160m, Status = "Partial" },
                new() { InvoiceCode = "INV-1045", PatientId = PatId("Charles Okonkwo"), InvoiceDate = "Sep 10, 2026", DueDate = "Sep 24, 2026", Service = "ICU — 2 Days", RoomCharge = 3200m, TotalAmount = 3200m, PaidAmount = 2800m, BalanceAmount = 400m, Status = "Pending" },
            };
            await invCol.InsertManyAsync(invs, cancellationToken: ct);
        }

        var invoices = await invCol.Find(_ => true).ToListAsync(ct);
        var payCol = ctx.GetCollection<Payment>(CollectionNames.Payments);
        if (await payCol.CountDocumentsAsync(_ => true, cancellationToken: ct) == 0)
        {
            var payments = invoices.Where(i => i.PaidAmount > 0).Select((inv, idx) => new Payment
            {
                PaymentCode = $"PAY-{(1001 + idx)}",
                InvoiceId = inv.Id,
                InvoiceCode = inv.InvoiceCode,
                PatientId = inv.PatientId,
                Amount = inv.PaidAmount,
                PaymentMethod = idx % 2 == 0 ? "UPI" : "Card",
                ReferenceNumber = $"TXN-{840100 + idx}",
                Notes = "Initial payment / insurance settlement"
            }).ToList();
            await payCol.InsertManyAsync(payments, cancellationToken: ct);
        }

        var medCol = ctx.GetCollection<Medicine>(CollectionNames.Medicines);
        if (await medCol.CountDocumentsAsync(_ => true, cancellationToken: ct) == 0)
        {
            var meds = new List<Medicine>
            {
                new() { MedicineCode = "MED-01", Name = "Metformin 500mg", Category = "Antidiabetic", BatchNumber = "BCH-2611", Stock = 842, ReorderLevel = 200, ExpiryDate = "2027-03-01", Supplier = "PharmaCorp", UnitPrice = 0.45m, Status = "Active" },
                new() { MedicineCode = "MED-02", Name = "Amlodipine 5mg", Category = "Antihypertensive", BatchNumber = "BCH-2612", Stock = 56, ReorderLevel = 100, ExpiryDate = "2026-11-15", Supplier = "MediSupply", UnitPrice = 0.80m, Status = "Low Stock" },
                new() { MedicineCode = "MED-03", Name = "Amoxicillin 250mg", Category = "Antibiotic", BatchNumber = "BCH-2613", Stock = 620, ReorderLevel = 150, ExpiryDate = "2027-06-01", Supplier = "PharmaCorp", UnitPrice = 0.35m, Status = "Active" },
                new() { MedicineCode = "MED-04", Name = "Ibuprofen 400mg", Category = "NSAID", BatchNumber = "BCH-2614", Stock = 1200, ReorderLevel = 300, ExpiryDate = "2028-01-01", Supplier = "GenericMed", UnitPrice = 0.20m, Status = "Active" },
                new() { MedicineCode = "MED-05", Name = "Atorvastatin 20mg", Category = "Statin", BatchNumber = "BCH-2615", Stock = 38, ReorderLevel = 100, ExpiryDate = "2026-12-20", Supplier = "MediSupply", UnitPrice = 1.20m, Status = "Low Stock" },
                new() { MedicineCode = "MED-06", Name = "Omeprazole 20mg", Category = "PPI", BatchNumber = "BCH-2616", Stock = 540, ReorderLevel = 200, ExpiryDate = "2027-04-01", Supplier = "GenericMed", UnitPrice = 0.55m, Status = "Active" },
            };
            await medCol.InsertManyAsync(meds, cancellationToken: ct);
        }

        var labReqCol = ctx.GetCollection<LaboratoryRequest>(CollectionNames.LaboratoryRequests);
        var labRepCol = ctx.GetCollection<LaboratoryReport>(CollectionNames.LaboratoryReports);
        if (await labReqCol.CountDocumentsAsync(_ => true, cancellationToken: ct) == 0)
        {
            var reqs = new List<LaboratoryRequest>
            {
                new() { RequestCode = "LAB-501", PatientId = PatId("Robert Kauffman"), DoctorId = DocId("Dr. Priya Nair"), TestName = "HbA1c Panel", Category = "Biochemistry", RequestDate = "Sep 9, 2026", SampleDate = "Sep 9, 2026", Priority = "Routine", Status = "Completed" },
                new() { RequestCode = "LAB-502", PatientId = PatId("Charles Okonkwo"), DoctorId = DocId("Dr. Priya Nair"), TestName = "Complete Blood Count", Category = "Hematology", RequestDate = "Sep 9, 2026", SampleDate = "Sep 9, 2026", Priority = "Routine", Status = "Completed" },
                new() { RequestCode = "LAB-503", PatientId = PatId("Aisha Thompson"), DoctorId = DocId("Dr. James Osei"), TestName = "Abdominal Ultrasound", Category = "Radiology", RequestDate = "Sep 8, 2026", SampleDate = "Sep 8, 2026", Priority = "Urgent", Status = "Processing" },
                new() { RequestCode = "LAB-504", PatientId = PatId("David Hernandez"), DoctorId = DocId("Dr. Chen Wei"), TestName = "ECG + Holter Monitor", Category = "Cardiology", RequestDate = "Sep 7, 2026", SampleDate = "Sep 7, 2026", Priority = "Routine", Status = "Completed" },
                new() { RequestCode = "LAB-505", PatientId = PatId("Margaret Sullivan"), DoctorId = DocId("Dr. Chen Wei"), TestName = "Lipid Profile", Category = "Biochemistry", RequestDate = "Sep 10, 2026", SampleDate = "Sep 10, 2026", Priority = "Urgent", Status = "Pending" },
                new() { RequestCode = "LAB-506", PatientId = PatId("Sarah Lindqvist"), DoctorId = DocId("Dr. James Osei"), TestName = "MRI Brain", Category = "Radiology", RequestDate = "Sep 10, 2026", SampleDate = "Sep 10, 2026", Priority = "Routine", Status = "Sample Collected" },
            };
            await labReqCol.InsertManyAsync(reqs, cancellationToken: ct);

            var reports = new List<LaboratoryReport>
            {
                new() { ReportCode = "REP-501", LaboratoryRequestId = reqs[0].Id, PatientId = reqs[0].PatientId, ResultSummary = "7.8%", ReportFileName = "hba1c-robert-kauffman.pdf" },
                new() { ReportCode = "REP-502", LaboratoryRequestId = reqs[1].Id, PatientId = reqs[1].PatientId, ResultSummary = "Abnormal", ReportFileName = "cbc-charles-okonkwo.pdf" },
                new() { ReportCode = "REP-504", LaboratoryRequestId = reqs[3].Id, PatientId = reqs[3].PatientId, ResultSummary = "AF detected", ReportFileName = "ecg-david-hernandez.pdf" },
            };
            await labRepCol.InsertManyAsync(reports, cancellationToken: ct);
        }

        var rxCol = ctx.GetCollection<Prescription>(CollectionNames.Prescriptions);
        if (await rxCol.CountDocumentsAsync(_ => true, cancellationToken: ct) == 0)
        {
            var rxs = new List<Prescription>
            {
                new() { PrescriptionCode = "RX-101", PatientId = PatId("Margaret Sullivan"), DoctorId = DocId("Dr. Chen Wei"), MedicineName = "Amlodipine 5mg", Dosage = "1 tab once daily", Duration = "30 days", PrescribedDate = "Sep 3, 2026" },
                new() { PrescriptionCode = "RX-102", PatientId = PatId("Robert Kauffman"), DoctorId = DocId("Dr. Priya Nair"), MedicineName = "Metformin 500mg", Dosage = "1 tab twice daily", Duration = "30 days", PrescribedDate = "Sep 5, 2026" },
                new() { PrescriptionCode = "RX-103", PatientId = PatId("David Hernandez"), DoctorId = DocId("Dr. Chen Wei"), MedicineName = "Atorvastatin 20mg", Dosage = "1 tab at bedtime", Duration = "15 days", PrescribedDate = "Sep 1, 2026" },
            };
            await rxCol.InsertManyAsync(rxs, cancellationToken: ct);
        }

        var notifCol = ctx.GetCollection<Notification>(CollectionNames.Notifications);
        if (await notifCol.CountDocumentsAsync(_ => true, cancellationToken: ct) == 0)
        {
            var notifs = new List<Notification>
            {
                new() { Title = "Low Pharmacy Stock", Description = "Amlodipine 5mg — low stock (56 units)", Page = "Pharmacy", Severity = "warning", TargetRoles = new() { "Administrator", "Manager", "Pharmacy" } },
                new() { Title = "Critical Vitals Alert", Description = "Charles Okonkwo — critical vitals", Page = "Admissions", Severity = "danger", TargetRoles = new() { "Administrator", "Manager", "Doctor", "Nursing" } },
                new() { Title = "Laboratory Queue", Description = "3 lab reports awaiting review", Page = "Laboratory", Severity = "info", TargetRoles = new() { "Administrator", "Manager", "Laboratory", "Doctor" } },
            };
            await notifCol.InsertManyAsync(notifs, cancellationToken: ct);
        }

        var settingsCol = ctx.GetCollection<HospitalSettings>(CollectionNames.HospitalSettings);
        if (await settingsCol.CountDocumentsAsync(_ => true, cancellationToken: ct) == 0)
        {
            await settingsCol.InsertOneAsync(new HospitalSettings(), cancellationToken: ct);
        }
    }

    private static List<string> ExpandDays(string rangeLabel)
    {
        var all = new[] { "Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat" };
        var parts = rangeLabel.Split('-');
        if (parts.Length == 2)
        {
            var start = Array.FindIndex(all, d => d.Equals(parts[0].Trim(), StringComparison.OrdinalIgnoreCase));
            var end = Array.FindIndex(all, d => d.Equals(parts[1].Trim(), StringComparison.OrdinalIgnoreCase));
            if (start >= 0 && end >= 0)
            {
                var result = new List<string>();
                for (var i = 0; i < 7; i++)
                {
                    var idx = (start + i) % 7;
                    result.Add(all[idx]);
                    if (idx == end) break;
                }
                return result;
            }
        }
        return new List<string> { "Mon", "Tue", "Wed", "Thu", "Fri" };
    }
}
