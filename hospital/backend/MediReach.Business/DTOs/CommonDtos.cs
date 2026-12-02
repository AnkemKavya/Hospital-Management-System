namespace MediReach.Business.DTOs;

public class ApiErrorResponse
{
    public int StatusCode { get; set; }
    public string Error { get; set; } = string.Empty;
    public string Message { get; set; } = string.Empty;
    public Dictionary<string, string>? Details { get; set; }
    public DateTime TimestampUtc { get; set; } = DateTime.UtcNow;
}

public class ApiMessageResponse
{
    public bool Ok { get; set; } = true;
    public string Message { get; set; } = string.Empty;
}

public class AppException : Exception
{
    public int StatusCode { get; }
    public string ErrorCode { get; }

    public AppException(string message, int statusCode = 400, string errorCode = "BadRequest")
        : base(message)
    {
        StatusCode = statusCode;
        ErrorCode = errorCode;
    }
}

public class ValidationException : AppException
{
    public ValidationException(string message) : base(message, 400, "ValidationError") { }
}

public class UnauthorizedException : AppException
{
    public UnauthorizedException(string message) : base(message, 401, "Unauthorized") { }
}

public class ForbiddenException : AppException
{
    public ForbiddenException(string message) : base(message, 403, "Forbidden") { }
}

public class NotFoundException : AppException
{
    public NotFoundException(string message) : base(message, 404, "NotFound") { }
}

public class ConflictException : AppException
{
    public ConflictException(string message) : base(message, 409, "Conflict") { }
}
