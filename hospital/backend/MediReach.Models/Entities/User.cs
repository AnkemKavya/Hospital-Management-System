using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace MediReach.Models.Entities;

[BsonIgnoreExtraElements]
public class User
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string Id { get; set; } = string.Empty;

    public string AccountCode { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string PasswordHash { get; set; } = string.Empty;
    public string Role { get; set; } = "Receptionist";
    public string Department { get; set; } = string.Empty;
    public string Designation { get; set; } = string.Empty;
    public string AssignedWard { get; set; } = string.Empty;
    public string LinkedType { get; set; } = "staff"; // admin | doctor | staff

    [BsonRepresentation(BsonType.ObjectId)]
    public string? LinkedEntityId { get; set; }

    public string LinkedCode { get; set; } = string.Empty;
    public string Status { get; set; } = "Active"; // Active | Inactive
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAtUtc { get; set; } = DateTime.UtcNow;
}
