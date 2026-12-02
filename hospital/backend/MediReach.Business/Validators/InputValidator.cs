using System.Globalization;
using System.Text.RegularExpressions;
using MediReach.Business.DTOs;

namespace MediReach.Business.Validators;

public static class InputValidator
{
    private static readonly Regex EmailRegex = new(@"^[^\s@]+@[^\s@]+\.[^\s@]+$", RegexOptions.Compiled);
    private static readonly Regex DoctorDesignationRegex = new(@"\bdoctor\b|\bphysician\b|\bsurgeon\b", RegexOptions.IgnoreCase | RegexOptions.Compiled);

    public static void ValidateRequired(string? value, string fieldName)
    {
        if (string.IsNullOrWhiteSpace(value))
            throw new ValidationException($"{fieldName} is required.");
    }

    public static void ValidateEmail(string? email, string fieldName = "Email")
    {
        if (string.IsNullOrWhiteSpace(email) || !EmailRegex.IsMatch(email.Trim()))
            throw new ValidationException($"Please provide a valid {fieldName}.");
    }

    public static void ValidateNonDoctorStaff(string name, string designation)
    {
        if (DoctorDesignationRegex.IsMatch(designation) || name.Trim().StartsWith("Dr.", StringComparison.OrdinalIgnoreCase))
            throw new ValidationException("Doctors must be managed on the Doctors endpoint/page, not inside Staff management.");
    }

    public static string GetInitials(string? name)
    {
        if (string.IsNullOrWhiteSpace(name)) return "NA";
        var cleaned = Regex.Replace(name.Trim(), @"^Dr\.\s*", "", RegexOptions.IgnoreCase);
        var parts = cleaned.Split(' ', StringSplitOptions.RemoveEmptyEntries);
        if (parts.Length == 0) return "NA";
        if (parts.Length == 1) return parts[0][..Math.Min(2, parts[0].Length)].ToUpperInvariant();
        return $"{char.ToUpperInvariant(parts[0][0])}{char.ToUpperInvariant(parts[^1][0])}";
    }

    public static string NormalizeIsoDate(string? dateInput, string fallbackIso = "2026-09-11")
    {
        if (string.IsNullOrWhiteSpace(dateInput)) return fallbackIso;
        var s = dateInput.Trim();
        if (DateTime.TryParseExact(s, new[] { "yyyy-MM-dd", "MMM d, yyyy", "MMM dd, yyyy", "dd/MM/yyyy", "MM/dd/yyyy" },
            CultureInfo.InvariantCulture, DateTimeStyles.None, out var parsed))
        {
            return parsed.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
        }
        if (DateTime.TryParse(s, CultureInfo.InvariantCulture, DateTimeStyles.None, out var any))
        {
            return any.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
        }
        return fallbackIso;
    }

    public static string FormatDisplayDate(string? dateInput, string preferredFormat = "MMM D, YYYY")
    {
        if (string.IsNullOrWhiteSpace(dateInput)) return string.Empty;
        if (!DateTime.TryParse(NormalizeIsoDate(dateInput, ""), CultureInfo.InvariantCulture, DateTimeStyles.None, out var dt))
            return dateInput.Trim();

        return preferredFormat switch
        {
            "DD/MM/YYYY" => dt.ToString("dd/MM/yyyy", CultureInfo.InvariantCulture),
            "YYYY-MM-DD" => dt.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture),
            _ => dt.ToString("MMM d, yyyy", CultureInfo.InvariantCulture)
        };
    }

    public static DateTime? TryParseDate(string? dateInput)
    {
        if (string.IsNullOrWhiteSpace(dateInput)) return null;
        var iso = NormalizeIsoDate(dateInput, "");
        if (DateTime.TryParseExact(iso, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var dt))
            return dt.Date;
        return null;
    }

    public static HashSet<string> ParseWorkingDayRange(string? daysRange)
    {
        var all = new[] { "Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat" };
        if (string.IsNullOrWhiteSpace(daysRange))
            return new HashSet<string>(new[] { "Mon", "Tue", "Wed", "Thu", "Fri" }, StringComparer.OrdinalIgnoreCase);

        var cleaned = daysRange.Trim();
        var parts = cleaned.Split('-');
        if (parts.Length == 2)
        {
            var start = Array.FindIndex(all, d => d.Equals(parts[0].Trim(), StringComparison.OrdinalIgnoreCase));
            var end = Array.FindIndex(all, d => d.Equals(parts[1].Trim(), StringComparison.OrdinalIgnoreCase));
            if (start >= 0 && end >= 0)
            {
                var set = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
                for (var i = 0; i < 7; i++)
                {
                    var idx = (start + i) % 7;
                    set.Add(all[idx]);
                    if (idx == end) break;
                }
                return set;
            }
        }
        return new HashSet<string>(cleaned.Split(',', StringSplitOptions.RemoveEmptyEntries).Select(d => d.Trim()), StringComparer.OrdinalIgnoreCase);
    }

    public static string CategoryToWardBucket(string? admissionCategory)
    {
        var s = (admissionCategory ?? string.Empty).ToLowerInvariant();
        if (s.Contains("icu")) return "ICU";
        if (s.Contains("pediatric")) return "Pediatrics";
        if (s.Contains("surgery")) return "Surgery";
        return "General";
    }

    public static string ResolveStaffRole(string? designation, string? department)
    {
        var d = (designation ?? string.Empty).ToLowerInvariant();
        var dept = (department ?? string.Empty).ToLowerInvariant();
        if (d.Contains("administrator")) return "Administrator";
        if (d.Contains("manager") && dept.Contains("administration")) return "Manager";
        if (d.Contains("reception") || d.Contains("front desk") || d.Contains("office") || d.Contains("administrative officer") || dept == "reception") return "Receptionist";
        if (d.Contains("nurse") || dept == "nursing") return "Nursing";
        if (d.Contains("lab")) return "Laboratory";
        if (d.Contains("billing") || d.Contains("accountant") || d.Contains("cashier") || dept == "finance") return "Billing";
        if (d.Contains("hr") || dept == "human resources") return "HR";
        if (d.Contains("pharmacy")) return "Pharmacy";
        if (d.Contains("cleaner") || d.Contains("housekeeping") || d.Contains("ward assistant") || d.Contains("maintenance") || dept == "hospital operations") return "Housekeeping";
        if (d.Contains("security")) return "Security";
        return "Receptionist";
    }

    public static string NextCode<T>(IEnumerable<T> items, Func<T, string> selector, string prefix, int startNum, int padWidth)
    {
        var max = startNum - 1;
        foreach (var item in items)
        {
            var raw = selector(item);
            var m = Regex.Match(raw ?? string.Empty, @"(\d+)$");
            if (m.Success && int.TryParse(m.Value, out var n) && n > max) max = n;
        }
        return $"{prefix}{(max + 1).ToString().PadLeft(padWidth, '0')}";
    }
}
