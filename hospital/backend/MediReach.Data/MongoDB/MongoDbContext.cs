using MongoDB.Bson;
using MongoDB.Driver;

namespace MediReach.Data.MongoDB;

public class MongoDbContext
{
    private readonly IMongoClient _client;
    private readonly IMongoDatabase _database;

    public MongoDbContext(MongoDbSettings settings)
    {
        if (string.IsNullOrWhiteSpace(settings.ConnectionString))
        {
            throw new InvalidOperationException("MongoDB connection string is not configured in environment variables.");
        }

        var mongoUrl = MongoUrl.Create(settings.ConnectionString);
        var dbName = !string.IsNullOrWhiteSpace(mongoUrl.DatabaseName)
            ? mongoUrl.DatabaseName
            : (!string.IsNullOrWhiteSpace(settings.DatabaseName) ? settings.DatabaseName : "MediReachDB");

        var clientSettings = MongoClientSettings.FromConnectionString(settings.ConnectionString);
        clientSettings.ServerSelectionTimeout = TimeSpan.FromSeconds(10);
        clientSettings.ConnectTimeout = TimeSpan.FromSeconds(10);

        _client = new MongoClient(clientSettings);
        _database = _client.GetDatabase(dbName);
    }

    public IMongoClient Client => _client;
    public IMongoDatabase Database => _database;
    public string DatabaseName => _database.DatabaseNamespace.DatabaseName;

    public IMongoCollection<T> GetCollection<T>(string name) => _database.GetCollection<T>(name);

    public async Task<bool> PingAsync(CancellationToken cancellationToken = default)
    {
        var command = new BsonDocument("ping", 1);
        await _database.RunCommandAsync<BsonDocument>(command, cancellationToken: cancellationToken);
        return true;
    }

    public async Task<List<string>> ListCollectionNamesAsync(CancellationToken cancellationToken = default)
    {
        using var cursor = await _database.ListCollectionNamesAsync(cancellationToken: cancellationToken);
        return await cursor.ToListAsync(cancellationToken);
    }
}
