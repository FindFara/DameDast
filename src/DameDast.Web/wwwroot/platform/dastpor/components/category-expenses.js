
import { maybeFinanceChart } from "./shared/finance.js";

export default function render(c) {
const chart=maybeFinanceChart("category-expenses",c);if(chart!==null)return chart;
return "";
}
