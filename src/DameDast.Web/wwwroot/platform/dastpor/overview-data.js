import { monthOf, shiftMonth } from "../../calendar.js";
import { cashForAccount } from "./widgets.js";

// Keep monetary aggregation in integers; transfers never count as income/expense.
export function overviewData(records, date) {
  const active = records.filter(row => !row.deleted);
  const accounts = active.filter(row => row.kind === "account");
  const movements = active.filter(row => row.kind === "transaction");
  const month = monthOf(date);
  const months = Array.from({ length: 6 }, (_, i) => ({ month: shiftMonth(month, i - 5), income: 0n, expense: 0n }));
  const indexed = new Map(months.map(point => [point.month, point]));
  const categories = new Map();
  for (const row of movements) {
    const { type, amount, category } = row.data;
    if (!["income", "expense"].includes(type)) continue;
    const key = monthOf(row.data.date), value = BigInt(amount);
    const point = indexed.get(key);
    if (point) point[type] += value;
    if (key === month && type === "expense") categories.set(category, (categories.get(category) || 0n) + value);
  }
  const breakdown = [...categories].map(([category, value]) => ({ category, value }))
    .sort((a, b) => a.value > b.value ? -1 : a.value < b.value ? 1 : 0);
  return {
    accounts, movements, month, months,
    balance: accounts.reduce((sum, account) => sum + cashForAccount(account, movements), 0n),
    income: months.at(-1).income,
    expense: months.at(-1).expense,
    breakdown,
    // Installment payments already have linked expense transactions; don't double count them.
    activities: [...movements].sort((a, b) => b.data.date.localeCompare(a.data.date) || String(b.updatedAt || b.id).localeCompare(String(a.updatedAt || a.id))).slice(0, 40),
  };
}
