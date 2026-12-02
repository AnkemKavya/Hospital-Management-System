using MediReach.API.Extensions;
using MediReach.API.Middleware;
using MediReach.Business.Services;
using MediReach.Data.MongoDB;

EnvLoader.LoadEnvironmentVariables();

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddMediReachArchitecture();
builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();

var app = builder.Build();

app.UseMiddleware<GlobalExceptionMiddleware>();

app.UseSwagger();
app.UseSwaggerUI(c =>
{
    c.SwaggerEndpoint("/swagger/v1/swagger.json", "MediReach HMS API v1");
});

app.UseCors("FrontendPolicy");
app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

// Ensure indexes and seed initial MongoDB collections if empty
using (var scope = app.Services.CreateScope())
{
    var mongoContext = scope.ServiceProvider.GetRequiredService<MongoDbContext>();
    var hasher = scope.ServiceProvider.GetRequiredService<PasswordHasherService>();
    await DatabaseInitializer.InitializeAndSeedAsync(mongoContext, hasher.Hash);
}

app.Run();
