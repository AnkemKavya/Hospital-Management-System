using System.Security.Claims;
using MediReach.Business.DTOs;

namespace MediReach.API.Extensions;

public static class ClaimsExtensions
{
    public static AuthUserDto ToAuthUser(this ClaimsPrincipal principal)
    {
        var userId = principal.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;
        if (string.IsNullOrEmpty(userId))
            throw new UnauthorizedException("Authentication token is missing user identity.");

        return new AuthUserDto
        {
            UserId = userId,
            Id = principal.FindFirstValue("account_code") ?? string.Empty,
            Name = principal.FindFirstValue(ClaimTypes.Name) ?? string.Empty,
            Email = principal.FindFirstValue(ClaimTypes.Email) ?? string.Empty,
            Role = principal.FindFirstValue(ClaimTypes.Role) ?? string.Empty,
            Department = principal.FindFirstValue("department") ?? string.Empty,
            Designation = principal.FindFirstValue("designation") ?? string.Empty,
            AssignedWard = principal.FindFirstValue("assigned_ward") ?? string.Empty,
            LinkedType = principal.FindFirstValue("linked_type") ?? string.Empty,
            LinkedEntityId = principal.FindFirstValue("linked_entity_id") ?? string.Empty,
            LinkedId = principal.FindFirstValue("linked_code") ?? string.Empty,
            Status = "Active"
        };
    }
}
