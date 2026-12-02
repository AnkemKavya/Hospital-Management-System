using System.Linq.Expressions;
using MediReach.Data.Interfaces;
using MediReach.Data.MongoDB;
using MongoDB.Bson;
using MongoDB.Driver;

namespace MediReach.Data.Repositories;

public class MongoRepository<T> : IMongoRepository<T> where T : class
{
    private readonly IMongoCollection<T> _collection;

    public MongoRepository(MongoDbContext context, string collectionName)
    {
        _collection = context.GetCollection<T>(collectionName);
    }

    public IMongoCollection<T> Collection => _collection;

    protected static FilterDefinition<T> IdFilter(string id)
    {
        return ObjectId.TryParse(id, out var objectId)
            ? Builders<T>.Filter.Eq("_id", objectId)
            : Builders<T>.Filter.Eq("_id", id);
    }

    public async Task<List<T>> GetAllAsync(CancellationToken ct = default)
        => await _collection.Find(_ => true).ToListAsync(ct);

    public async Task<T?> GetByIdAsync(string id, CancellationToken ct = default)
    {
        if (!ObjectId.TryParse(id, out _)) return null;
        return await _collection.Find(IdFilter(id)).FirstOrDefaultAsync(ct);
    }

    public async Task<List<T>> FindAsync(Expression<Func<T, bool>> predicate, CancellationToken ct = default)
        => await _collection.Find(predicate).ToListAsync(ct);

    public async Task<T?> FindOneAsync(Expression<Func<T, bool>> predicate, CancellationToken ct = default)
        => await _collection.Find(predicate).FirstOrDefaultAsync(ct);

    public async Task<T> CreateAsync(T entity, CancellationToken ct = default)
    {
        await _collection.InsertOneAsync(entity, cancellationToken: ct);
        return entity;
    }

    public async Task<bool> ReplaceAsync(string id, T entity, CancellationToken ct = default)
    {
        var res = await _collection.ReplaceOneAsync(IdFilter(id), entity, cancellationToken: ct);
        return res.IsAcknowledged && res.ModifiedCount > 0;
    }

    public async Task<bool> DeleteAsync(string id, CancellationToken ct = default)
    {
        var res = await _collection.DeleteOneAsync(IdFilter(id), ct);
        return res.IsAcknowledged && res.DeletedCount > 0;
    }
}
