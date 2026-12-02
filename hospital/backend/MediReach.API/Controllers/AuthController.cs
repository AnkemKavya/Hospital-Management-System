using MediReach.API.Extensions;
using MediReach.Business.DTOs;
using MediReach.Business.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace MediReach.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly IAuthService _authService;

    public AuthController(IAuthService authService)
    {
        _authService = authService;
    }

    [AllowAnonymous]
    [HttpGet("accounts")]
    public async Task<ActionResult<List<AuthUserDto>>> GetLoginDirectory(CancellationToken ct)
        => Ok(await _authService.GetLoginDirectoryAsync(ct));

    [AllowAnonymous]
    [HttpPost("login")]
    public async Task<ActionResult<LoginResponseDto>> Login([FromBody] LoginRequestDto request, CancellationToken ct)
        => Ok(await _authService.LoginAsync(request, ct));

    [Authorize]
    [HttpGet("me")]
    public async Task<ActionResult<object>> Me(CancellationToken ct)
    {
        var actor = User.ToAuthUser();
        var user = await _authService.GetCurrentUserAsync(actor.UserId, ct);
        return Ok(new
        {
            user,
            permissions = _authService.GetPermissionsForRole(user.Role)
        });
    }

    [AllowAnonymous]
    [HttpPost("reset-password")]
    public async Task<ActionResult<ApiMessageResponse>> ResetPassword([FromBody] ResetPasswordRequestDto request, CancellationToken ct)
    {
        AuthUserDto? actor = User.Identity?.IsAuthenticated == true ? User.ToAuthUser() : null;
        await _authService.ResetPasswordAsync(request, actor, ct);
        return Ok(new ApiMessageResponse { Ok = true, Message = $"Password updated for {request.Email}." });
    }

    [Authorize(Roles = "Administrator,Manager,HR")]
    [HttpPatch("accounts/{linkedId}/status")]
    public async Task<ActionResult<ApiMessageResponse>> UpdateAccountStatus(
        string linkedId,
        [FromBody] AccountStatusUpdateDto request,
        CancellationToken ct)
    {
        await _authService.UpdateAccountStatusAsync(linkedId, request.Status, User.ToAuthUser(), ct);
        return Ok(new ApiMessageResponse { Ok = true, Message = $"Login account marked {request.Status}." });
    }
}
