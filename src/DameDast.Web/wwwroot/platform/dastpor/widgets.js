import netWorth from "./components/net-worth.js";
import investments from "./components/investments.js";
import accounts from "./components/accounts.js";
import monthlyIncome from "./components/monthly-income.js";
import monthlyExpenses from "./components/monthly-expenses.js";
import cashFlow from "./components/cash-flow.js";
import installments from "./components/installments.js";
import budget from "./components/budget.js";
import recentTransactions from "./components/recent-transactions.js";
import savingsGoals from "./components/savings-goals.js";
import yearIncome from "./components/year-income.js";
import yearExpenses from "./components/year-expenses.js";
import yearBalance from "./components/year-balance.js";
import categoryExpenses from "./components/category-expenses.js";
export { cashForAccount } from "./components/shared/finance.js";
const components = Object.freeze({
  "net-worth":netWorth,
  "investments":investments,
  "accounts":accounts,
  "monthly-income":monthlyIncome,
  "monthly-expenses":monthlyExpenses,
  "cash-flow":cashFlow,
  "installments":installments,
  "budget":budget,
  "recent-transactions":recentTransactions,
  "savings-goals":savingsGoals,
  "year-income":yearIncome,
  "year-expenses":yearExpenses,
  "year-balance":yearBalance,
  "category-expenses":categoryExpenses
});
export function financeWidgets(key,c) { return Object.hasOwn(components,key) ? components[key](c) : ""; }
