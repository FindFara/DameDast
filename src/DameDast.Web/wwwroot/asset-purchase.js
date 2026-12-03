export function assetPurchaseEffect(records, change) {
  if (change.kind !== "assetPosition" || change.delete) return null;
  const old = records.find(record => record.id === change.id)?.data;
  const purchase = change.data.purchase || old?.purchase;
  if (!purchase) return null;
  const previous = records.find(record => record.id === purchase.transactionId);
  return {
    id: purchase.transactionId, kind: "transaction", version: (previous?.version || 0) + 1,
    deleted: !change.data.purchase,
    data: change.data.purchase ? {
      accountId: purchase.accountId, destinationId: null, type: "transfer", amount: purchase.amount,
      category: "Other", date: purchase.date, note: change.data.name, assetPositionId: change.id,
    } : previous?.data,
  };
}
