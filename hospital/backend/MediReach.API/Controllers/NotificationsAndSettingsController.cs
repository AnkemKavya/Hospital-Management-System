using MediReach.API.Extensions;
using MediReach.Business.DTOs;
using MediReach.Business.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace MediReach.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class NotificationsController : ControllerBase
{
    private readonly INotificationService _notifications;

    public NotificationsController(INotificationService notifications)
    {
        _notifications = notifications;
    }

    [HttpGet]
    public async Task<ActionResult<List<NotificationDto>>> GetAll([FromQuery] bool unreadOnly = false, CancellationToken ct = default)
        => Ok(await _notifications.GetForUserAsync(User.ToAuthUser(), unreadOnly, ct));

    [HttpGet("unread")]
    public async Task<ActionResult<List<NotificationDto>>> GetUnread(CancellationToken ct)
        => Ok(await _notifications.GetForUserAsync(User.ToAuthUser(), true, ct));

    [HttpPost]
    [Authorize(Roles = "Administrator,Manager,Receptionist,Doctor,Laboratory,Pharmacy,Billing,HR")]
    public async Task<ActionResult<NotificationDto>> Create([FromBody] CreateNotificationDto dto, CancellationToken ct)
        => Ok(await _notifications.CreateAsync(dto, ct));

    [HttpPatch("{id}/read")]
    public async Task<ActionResult<ApiMessageResponse>> MarkAsRead(string id, CancellationToken ct)
    {
        await _notifications.MarkAsReadAsync(id, User.ToAuthUser(), ct);
        return Ok(new ApiMessageResponse { Ok = true, Message = "Notification marked as read." });
    }

    [HttpPost("read-all")]
    public async Task<ActionResult<ApiMessageResponse>> MarkAllAsRead(CancellationToken ct)
    {
        await _notifications.MarkAllAsReadAsync(User.ToAuthUser(), ct);
        return Ok(new ApiMessageResponse { Ok = true, Message = "All notifications marked as read." });
    }
}

[ApiController]
[Route("api/[controller]")]
public class SettingsController : ControllerBase
{
    private readonly ISettingsService _settings;

    public SettingsController(ISettingsService settings)
    {
        _settings = settings;
    }

    [AllowAnonymous]
    [HttpGet("public")]
    public async Task<ActionResult<HospitalBrandingDto>> GetPublicBranding(CancellationToken ct)
        => Ok(await _settings.GetPublicBrandingAsync(ct));

    [Authorize]
    [HttpGet]
    public async Task<ActionResult<HospitalSettingsDto>> GetSettings(CancellationToken ct)
        => Ok(await _settings.GetSettingsAsync(User.ToAuthUser(), ct));

    [Authorize(Roles = "Administrator,Manager")]
    [HttpPut]
    public async Task<ActionResult<HospitalSettingsDto>> UpdateSettings([FromBody] HospitalSettingsDto dto, CancellationToken ct)
        => Ok(await _settings.UpdateSettingsAsync(dto, User.ToAuthUser(), ct));
}
