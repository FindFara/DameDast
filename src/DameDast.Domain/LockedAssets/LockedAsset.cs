namespace DameDast.Domain;

public sealed record LockedAsset(string Name, decimal Amount, DateOnly? ReleaseDate, string Note, bool Released = false, LockedAssetRelease? Release = null, AssetPosition? Valuation = null);
public sealed record LockedAssetRelease(Guid TransactionId, Guid AccountId, DateOnly Date);
