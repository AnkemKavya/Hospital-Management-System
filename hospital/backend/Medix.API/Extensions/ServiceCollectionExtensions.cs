using System.Text;
using Medix.Business.Interfaces;
using Medix.Business.Services;
using Medix.Data.Interfaces;
using Medix.Data.MongoDB;
using Medix.Data.Repositories;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi;

namespace Medix.API.Extensions;

public static class ServiceCollectionExtensions
{
    public static IServiceCollection AddMedixArchitecture(this IServiceCollection services)
    {
        // MongoDB Configuration & Context
        var connectionString = EnvLoader.GetFirst("mongodb_URL", "MONGODB_URL", "MONGODB_URI", "MONGO_URI", "ConnectionStrings__MongoDb");
        var databaseName = EnvLoader.GetFirst("MONGODB_DATABASE");
        if (string.IsNullOrWhiteSpace(databaseName)) databaseName = "MedixDB";

        services.AddSingleton(new MongoDbSettings
        {
            ConnectionString = connectionString,
            DatabaseName = databaseName
        });
        services.AddSingleton<MongoDbContext>();

        // Security & JWT Options
        var jwtSecret = EnvLoader.GetFirst("JWT_SECRET");
        if (string.IsNullOrWhiteSpace(jwtSecret) || jwtSecret.Length < 32)
        {
            throw new InvalidOperationException("JWT_SECRET (min 32 characters) must be configured in environment variables.");
        }

        var jwtOptions = new JwtOptions
        {
            Secret = jwtSecret,
            Issuer = EnvLoader.GetFirst("JWT_ISSUER").NullIfEmpty() ?? "Medix.API",
            Audience = EnvLoader.GetFirst("JWT_AUDIENCE").NullIfEmpty() ?? "Medix.Client",
            ExpiryMinutes = int.TryParse(EnvLoader.GetFirst("JWT_EXPIRY_MINUTES"), out var exp) ? exp : 720
        };

        services.AddSingleton(jwtOptions);
        services.AddSingleton<PasswordHasherService>();
        services.AddSingleton<JwtTokenService>();

        // Data Access Layer (Repositories)
        services.AddScoped<IUserRepository, UserRepository>();
        services.AddScoped<IPatientRepository, PatientRepository>();
        services.AddScoped<IDoctorRepository, DoctorRepository>();
        services.AddScoped<IStaffRepository, StaffRepository>();
        services.AddScoped<IDepartmentRepository, DepartmentRepository>();
        services.AddScoped<IDoctorScheduleRepository, DoctorScheduleRepository>();
        services.AddScoped<IDoctorLeaveRepository, DoctorLeaveRepository>();
        services.AddScoped<IAppointmentRepository, AppointmentRepository>();
        services.AddScoped<IAdmissionRepository, AdmissionRepository>();
        services.AddScoped<IInvoiceRepository, InvoiceRepository>();
        services.AddScoped<IPaymentRepository, PaymentRepository>();
        services.AddScoped<IMedicineRepository, MedicineRepository>();
        services.AddScoped<ILaboratoryRepository, LaboratoryRepository>();
        services.AddScoped<IPrescriptionRepository, PrescriptionRepository>();
        services.AddScoped<INotificationRepository, NotificationRepository>();
        services.AddScoped<ISettingsRepository, SettingsRepository>();

        // Business Logic Layer (Services)
        services.AddScoped<IAuthService, AuthService>();
        services.AddScoped<IPatientService, PatientService>();
        services.AddScoped<IDoctorService, DoctorService>();
        services.AddScoped<IStaffService, StaffService>();
        services.AddScoped<IAppointmentService, AppointmentService>();
        services.AddScoped<IAdmissionService, AdmissionService>();
        services.AddScoped<IBillingService, BillingService>();
        services.AddScoped<IPharmacyService, PharmacyService>();
        services.AddScoped<ILaboratoryService, LaboratoryService>();
        services.AddScoped<IReportService, ReportService>();
        services.AddScoped<INotificationService, NotificationService>();
        services.AddScoped<ISettingsService, SettingsService>();

        // JWT Bearer Authentication
        services.AddAuthentication(options =>
        {
            options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
            options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
        }).AddJwtBearer(options =>
        {
            options.TokenValidationParameters = new TokenValidationParameters
            {
                ValidateIssuer = true,
                ValidateAudience = true,
                ValidateLifetime = true,
                ValidateIssuerSigningKey = true,
                ValidIssuer = jwtOptions.Issuer,
                ValidAudience = jwtOptions.Audience,
                IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtOptions.Secret)),
                ClockSkew = TimeSpan.FromMinutes(1)
            };
        });

        services.AddAuthorization();

        // CORS for completed React frontend (allow localhost and 127.0.0.1 dev origins)
        var allowedOrigins = (EnvLoader.GetFirst("ALLOWED_ORIGINS").NullIfEmpty() ?? "http://localhost:3001,http://localhost:3000,http://127.0.0.1:3001,http://127.0.0.1:3000")
            .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);

        services.AddCors(options =>
        {
            options.AddPolicy("FrontendPolicy", policy =>
            {
                policy.SetIsOriginAllowed(origin =>
                        allowedOrigins.Contains(origin, StringComparer.OrdinalIgnoreCase)
                        || (Uri.TryCreate(origin, UriKind.Absolute, out var uri)
                            && (uri.Host.Equals("localhost", StringComparison.OrdinalIgnoreCase)
                                || uri.Host.Equals("127.0.0.1", StringComparison.OrdinalIgnoreCase))))
                    .AllowAnyHeader()
                    .AllowAnyMethod()
                    .AllowCredentials();
            });
        });

        // Swagger / OpenAPI
        services.AddSwaggerGen(c =>
        {
            c.SwaggerDoc("v1", new OpenApiInfo
            {
                Title = "Medix HMS API",
                Version = "v1",
                Description = "ASP.NET Core Web API (.NET 10) with MongoDB & JWT RBAC for Medix Hospital Management System"
            });

            c.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
            {
                Name = "Authorization",
                Type = SecuritySchemeType.Http,
                Scheme = "bearer",
                BearerFormat = "JWT",
                In = ParameterLocation.Header,
                Description = "Enter JWT Bearer token"
            });
        });

        return services;
    }

    private static string? NullIfEmpty(this string value)
        => string.IsNullOrWhiteSpace(value) ? null : value.Trim();
}
