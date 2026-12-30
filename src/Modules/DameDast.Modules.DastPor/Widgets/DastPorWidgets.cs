using DameDast.WorkspaceEngine;

namespace DameDast.Modules.DastPor;

public sealed class DastPorWidgets() : ProductWidgets(ModuleRegistration.Key)
{
    public override IReadOnlyList<string> DefaultWidgets => Defaults("net-worth", "monthly-income", "monthly-expenses", "year-balance", "recent-transactions", "accounts");


    public override IReadOnlyDictionary<string, (int X, int Y)> DefaultPositions { get; } =
        new Dictionary<string, (int X, int Y)>
        {
            ["dastpor.net-worth"] = (10, 0),
            ["dastpor.monthly-income"] = (5, 0),
            ["dastpor.monthly-expenses"] = (0, 0),
            ["dastpor.year-balance"] = (0, 2),
            ["dastpor.recent-transactions"] = (9, 2),
            ["dastpor.accounts"] = (0, 6),
        };

    public override IReadOnlyList<WidgetDefinition> GetWidgets() =>
    new WidgetDefinition[]
    {
        Define("year-income", "امسال · درآمد", "درآمد ۱۲ ماه سال جاری", "reports", width:6, height:4),
        Define("year-expenses", "امسال · هزینه", "هزینه‌های ۱۲ ماه سال جاری", "reports", width:6, height:4),
        Define("year-balance", "امسال · تراز", "درآمد منهای هزینه در هر ماه سال", "reports", width: 9, height: 4),
        Define("category-expenses", "هزینه‌ها به تفکیک دسته", "هزینه‌های ماه جاری برای هر دسته", "reports", width:6, height:4),
        Define("net-worth", "Net worth", "Assets less recorded liabilities", "accounts", width: 5, height: 2),
        Define("accounts", "Accounts", "Accounts", "accounts", width: 9, height: 3),
        Define("investments", "Investments", "Investments", "assets"),
        Define("monthly-income", "Monthly income", "Monthly income", "transactions", width: 5, height: 2),
        Define("monthly-expenses", "Monthly expenses", "Monthly expenses", "transactions", width: 5, height: 2),
        Define("cash-flow", "Cash flow", "Cash flow", "reports"),
        Define("installments", "Installments", "Installments", "installments"),
        Define("budget", "Budgets", "Budgets", "budgets"),
        Define("recent-transactions", "Recent transactions", "Recent transactions", "transactions", width: 6, height: 7),
        Define("savings-goals", "Savings goals", "Savings goals", "reports")
    }.Select(definition => definition.Key is "dastpor.year-income" or "dastpor.year-expenses" or "dastpor.year-balance" or "dastpor.category-expenses" or "dastpor.monthly-income" or "dastpor.monthly-expenses" or "dastpor.cash-flow" or "dastpor.accounts"
        ? definition with { ConfigurationSchema = new Dictionary<string,string> { ["title"]="string", ["chartType"]="enum:bar,line,area,horizontal,pie" } }
        : definition).ToArray();
}

