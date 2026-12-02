using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace MediReach.Models.Entities;

[BsonIgnoreExtraElements]
public class Medicine
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string Id { get; set; } = string.Empty;

    public string MedicineCode { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public string BatchNumber { get; set; } = string.Empty;
    public int Stock { get; set; }
    public int ReorderLevel { get; set; } = 100;
    public string ExpiryDate { get; set; } = string.Empty; // YYYY-MM-DD or display
    public string Supplier { get; set; } = string.Empty;
    public decimal UnitPrice { get; set; }
    public string Currency { get; set; } = "INR";
    public string Status { get; set; } = "Active"; // Active | Low Stock
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
}
