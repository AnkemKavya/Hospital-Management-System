using Microsoft.AspNetCore.Mvc;
using MediReach.Data.MongoDB;

namespace MediReach.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class HealthController : ControllerBase
{
    private readonly MongoDbContext _mongoContext;

    public HealthController(MongoDbContext mongoContext)
    {
        _mongoContext = mongoContext;
    }

    [HttpGet]
    public async Task<IActionResult> GetHealth(CancellationToken cancellationToken)
    {
        try
        {
            await _mongoContext.PingAsync(cancellationToken);
            var collections = await _mongoContext.ListCollectionNamesAsync(cancellationToken);
            return Ok(new
            {
                status = "Healthy",
                database = _mongoContext.DatabaseName,
                connected = true,
                collections,
                timestampUtc = DateTime.UtcNow
            });
        }
        catch (Exception ex)
        {
            return StatusCode(503, new
            {
                status = "Unhealthy",
                database = _mongoContext.DatabaseName,
                connected = false,
                error = ex.Message,
                timestampUtc = DateTime.UtcNow
            });
        }
    }
}
