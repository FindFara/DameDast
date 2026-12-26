import { enMonths, faMonths } from "../../calendar.js";
import { escapeHtml as esc } from "../../finance.js";
import { getLanguage, localizedNumber as number, t } from "../../i18n.js";
import { bilingual as label } from "../shared/text.js";

const monthName = key => (getLanguage() === "fa" ? faMonths : enMonths)[Number(key.slice(5)) - 1];
const money = value => `${number(value)} ${t("toman")}`;
const ratio = (value, maximum) => Number(value * 100000n / maximum) / 100000;
const abs = value => value < 0n ? -value : value;
const hidden = () => `<p class="dastpor-chart-message">${label("Amounts hidden", "مبالغ پنهان است")}</p>`;
const table = (caption, columns, rows) => `<table class="sr-only"><caption>${caption}</caption><thead><tr>${columns.map(v => `<th scope="col">${v}</th>`).join("")}</tr></thead><tbody>${rows.map(row => `<tr>${row.map((v, i) => `<${i ? "td" : 'th scope="row"'}>${esc(v)}</${i ? "td" : "th"}>`).join("")}</tr>`).join("")}</tbody></table>`;
const grid = () => [28, 74, 120, 166, 212].map(y => `<line x1="24" y1="${y}" x2="476" y2="${y}" class="dastpor-chart-grid"/>`).join("");
const ticks = months => months.map((point, i) => `<text x="${40 + i * 85}" y="238" text-anchor="middle">${esc(monthName(point.month))}</text>`).join("");

export function cashflowChart(months, visible) {
  if (!visible) return hidden();
  const values = months.map(point => point.income - point.expense);
  const maximum = values.reduce((max, value) => abs(value) > max ? abs(value) : max, 1n);
  const negative = values.some(value => value < 0n), baseline = negative ? 120 : 212, amplitude = negative ? 90 : 184;
  const points = values.map((value, i) => [40 + i * 85, baseline - ratio(value, maximum) * amplitude]);
  // Monotone horizontal tangents preserve the actual extrema without invented values.
  let path = `M${points[0].join(" ")}`;
  points.slice(1).forEach(([x, y], i) => {
    const [px, py] = points[i], middle = (px + x) / 2;
    path += ` C${middle} ${py} ${middle} ${y} ${x} ${y}`;
  });
  const title = label("Cash flow", "جریان نقدی");
  return `<svg viewBox="0 0 500 250" role="img" aria-label="${title}" class="dastpor-chart" data-finance-chart="cashflow">
    <defs><linearGradient id="cashflow-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--chart-income)" stop-opacity=".22"/><stop offset="1" stop-color="var(--chart-income)" stop-opacity="0"/></linearGradient></defs>
    ${grid()}<path d="${path} L465 ${baseline} L40 ${baseline} Z" fill="url(#cashflow-fill)" stroke="none"/>
    ${negative ? `<line x1="24" y1="${baseline}" x2="476" y2="${baseline}" class="dastpor-zero-line"/>` : ""}
    <path d="${path}" fill="none" stroke="var(--chart-income)" stroke-width="3.5"/>
    ${points.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i === points.length - 1 ? 5.5 : 3}" fill="var(--chart-income)" stroke="var(--surface-solid)" stroke-width="2"><title>${esc(monthName(months[i].month) + " · " + money(values[i]))}</title></circle>`).join("")}${ticks(months)}</svg>
    ${table(title, [label("Month", "ماه"), title], months.map((point, i) => [monthName(point.month), money(values[i])]))}`;
}

export function incomeExpenseChart(months, visible) {
  if (!visible) return hidden();
  const maximum = months.flatMap(p => [p.income, p.expense]).reduce((max, value) => value > max ? value : max, 1n);
  const title = label("Income and expenses", "درآمد و هزینه");
  return `<svg viewBox="0 0 500 250" role="img" aria-label="${title}" class="dastpor-chart" data-finance-chart="comparison">${grid()}
    ${months.map((p, i) => ["income", "expense"].map((kind, j) => {
      const height = ratio(p[kind], maximum) * 184;
      return `<rect x="${22 + i * 85 + j * 20}" y="${212 - height}" width="16" height="${height}" rx="6" fill="var(--chart-${kind})" stroke="none"><title>${esc(monthName(p.month) + " · " + t(kind === "income" ? "Income" : "Expense") + " · " + money(p[kind]))}</title></rect>`;
    }).join("")).join("")}${ticks(months)}</svg>
    ${table(title, [label("Month", "ماه"), t("Income"), t("Expense")], months.map(p => [monthName(p.month), money(p.income), money(p.expense)]))}`;
}

export function expenseChart(breakdown, visible, categoryName) {
  if (!visible) return hidden();
  const total = breakdown.reduce((sum, item) => sum + item.value, 0n);
  if (!total) return `<p class="dastpor-chart-message">${label("No expenses this month.", "این ماه هزینه‌ای ثبت نشده است.")}</p>`;
  const slices = breakdown.length > 4 ? [...breakdown.slice(0, 3), { category: "Other", value: breakdown.slice(3).reduce((sum, x) => sum + x.value, 0n) }] : breakdown;
  let offset = 0;
  const title = label("Expense breakdown", "تفکیک هزینه‌ها");
  return `<div class="dastpor-expense-chart"><svg viewBox="0 0 240 240" role="img" aria-label="${title}" class="dastpor-donut">
    ${slices.map((item, i) => {
      const length = ratio(item.value, total) * 100, start = offset; offset += length;
      return `<circle cx="120" cy="120" r="92" pathLength="100" fill="none" stroke="var(--chart-${i + 1})" stroke-width="28" stroke-dasharray="${length} ${100 - length}" stroke-dashoffset="${-start}" transform="rotate(-90 120 120)"><title>${esc(categoryName(item.category) + " · " + money(item.value))}</title></circle>`;
    }).join("")}
    <text x="120" y="118" text-anchor="middle" class="dastpor-donut-value">${esc(number(total))}</text><text x="120" y="143" text-anchor="middle">${t("toman")}</text></svg>
    <ul class="dastpor-chart-legend">${slices.map((item, i) => `<li><i style="--legend-color:var(--chart-${i + 1})"></i><span dir="auto">${esc(categoryName(item.category))}</span><bdi>${number(Number(item.value * 1000n / total) / 10, 1)}٪</bdi></li>`).join("")}</ul></div>
    ${table(title, [label("Category", "دسته‌بندی"), label("Amount", "مبلغ")], breakdown.map(item => [categoryName(item.category), money(item.value)]))}`;
}
