using DameDast.WorkspaceEngine;

namespace DameDast.Modules.DastPor;

public sealed class DastPorWidgets() : ProductWidgets(ModuleRegistration.Key)
{
    public override IReadOnlyList<string> DefaultWidgets => Defaults("net-worth", "accounts", "investments", "monthly-income", "monthly-expenses", "cash-flow", "installments", "budget", "recent-transactions");

    public override IReadOnlyList<WidgetDefinition> GetWidgets() =>
    [
        Define("net-worth", "Net worth", "Assets less recorded liabilities", "accounts", width: 8),
        Define("accounts", "Accounts", "Accounts", "accounts"),
        Define("investments", "Investments", "Investments", "assets"),
        Define("monthly-income", "Monthly income", "Monthly income", "transactions"),
        Define("monthly-expenses", "Monthly expenses", "Monthly expenses", "transactions"),
        Define("cash-flow", "Cash flow", "Cash flow", "reports"),
        Define("installments", "Installments", "Installments", "installments"),
        Define("budget", "Budgets", "Budgets", "budgets"),
        Define("recent-transactions", "Recent transactions", "Recent transactions", "transactions"),
        Define("savings-goals", "Savings goals", "Savings goals", "reports")
    ];
}
