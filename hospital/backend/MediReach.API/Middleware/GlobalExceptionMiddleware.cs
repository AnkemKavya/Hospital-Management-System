using System.Net;
using System.Text.Json;
using MediReach.Business.DTOs;
using MongoDB.Driver;

namespace MediReach.API.Middleware;

public class GlobalExceptionMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<GlobalExceptionMiddleware> _logger;

    public GlobalExceptionMiddleware(RequestDelegate next, ILogger<GlobalExceptionMiddleware> logger)
    {
        _next = next;
        _logger = logger;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await _next(context);
        }
        catch (Exception ex)
        {
            await HandleExceptionAsync(context, ex);
        }
    }

    private async Task HandleExceptionAsync(HttpContext context, Exception exception)
    {
        var response = new ApiErrorResponse();

        switch (exception)
        {
            case AppException appEx:
                response.StatusCode = appEx.StatusCode;
                response.Error = appEx.ErrorCode;
                response.Message = appEx.Message;
                break;

            case MongoWriteException mwe when mwe.WriteError?.Category == ServerErrorCategory.DuplicateKey:
                response.StatusCode = (int)HttpStatusCode.Conflict;
                response.Error = "Conflict";
                response.Message = "A conflicting record already exists in the database.";
                break;

            case FormatException:
                response.StatusCode = (int)HttpStatusCode.BadRequest;
                response.Error = "ValidationError";
                response.Message = "Invalid identifier or input format.";
                break;

            default:
                _logger.LogError(exception, "Unhandled exception while processing {Method} {Path}", context.Request.Method, context.Request.Path);
                response.StatusCode = (int)HttpStatusCode.InternalServerError;
                response.Error = "ServerError";
                response.Message = "An unexpected error occurred while processing your request.";
                break;
        }

        context.Response.ContentType = "application/json";
        context.Response.StatusCode = response.StatusCode;
        var json = JsonSerializer.Serialize(response, new JsonSerializerOptions { PropertyNamingPolicy = JsonNamingPolicy.CamelCase });
        await context.Response.WriteAsync(json);
    }
}
