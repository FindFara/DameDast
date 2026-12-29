using DameDast.WorkspaceEngine;

namespace DameDast.Modules.DastPor;

public sealed class DastPorWidgets() : ProductWidgets(ModuleRegistration.Key)
{
    public override IReadOnlyList<string> DefaultWidgets => Defaults("year-income", "year-expenses", "year-balance", "category-expenses");

    public override IReadOnlyDictionary<string, (int X, int Y)> DefaultPositions { get; } =
        new Dictionary<string, (int X, int Y)>
        {
            ["dastpor.year-income"] = (0, 0), ["dastpor.year-expenses"] = (6, 0),
            ["dastpor.year-balance"] = (0, 4), ["dastpor.category-expenses"] = (6, 4)
        };

    public override IReadOnlyList<WidgetDefinition> GetWidgets() =>
    new WidgetDefinition[]
    {
        Define("year-income", "امسال · درآمد", "درآمد ۱۲ ماه سال جاری", "reports", width:6, height:4),
        Define("year-expenses", "امسال · هزینه", "هزینه‌های ۱۲ ماه سال جاری", "reports", width:6, height:4),
        Define("year-balance", "امسال · تراز", "درآمد منهای هزینه در هر ماه سال", "reports", width:6, height:4),
        Define("category-expenses", "هزینه‌ها به تفکیک دسته", "هزینه‌های ماه جاری برای هر دسته", "reports", width:6, height:4),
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
    }.Select(definition => definition.Key is "dastpor.year-income" or "dastpor.year-expenses" or "dastpor.year-balance" or "dastpor.category-expenses" or "dastpor.monthly-income" or "dastpor.monthly-expenses" or "dastpor.cash-flow" or "dastpor.accounts"
        ? definition with { ConfigurationSchema = new Dictionary<string,string> { ["title"]="string", ["chartType"]="enum:bar,line,area,horizontal,pie" } }
        : definition).ToArray();
}

