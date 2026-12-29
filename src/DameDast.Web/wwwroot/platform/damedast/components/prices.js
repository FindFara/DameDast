import { escapeHtml as esc } from "../../../finance.js";
import { localizedNumber, t } from "../../../i18n.js";
import { deskMarketQuote, marketMark, defaultMarketSymbols } from "../../../desk-markets.js";
import { instruments } from "../../../market-catalog.js";
import { bilingual } from "../../shared/text.js";

import { widgetButton as btn, widgetControls } from "../../shared/widget-button.js";

export default function pricesMarkup(c) {
  const selected=c.marketSymbols || defaultMarketSymbols;
  const controls=widgetControls([btn(t("Edit"),"edit-prices","more"),btn(bilingual("Choose prices","انتخاب ارزها"),"choose-prices","plus")]);
  return `${controls}<div class="desk-links-heading desk-prices-tools"><strong>${esc(c.widgetConfiguration?.title || bilingual("Markets","ویجت ارز"))}</strong></div><ul class="desk-prices ${c.priceEditing ? "is-editing" : ""}">${selected.map(symbol=>{
    const item=instruments.find(item=>item.symbol===symbol);if(!item)return "";
    const quote=deskMarketQuote(symbol,c.marketData,c.now),label=item.nameFa;
    const unit=quote?.unit || (item.unit.startsWith("USD") ? "USD" : "toman");
    const detail=label+" · "+(unit==="USD" ? "دلار" : "تومان");
    return `<li data-market-symbol="${esc(symbol)}"><div class="desk-market-identity"><span class="desk-market-mark">${marketMark(symbol)}</span>
      <span class="desk-market-name"><b dir="ltr" lang="en" title="${esc(item.name)}">${esc(symbol)}</b><small dir="rtl" lang="fa" title="${esc(detail)}">${esc(detail)}</small></span></div>
      <div class="desk-price-value"><strong dir="ltr">${quote ? localizedNumber(quote.price) : "—"}</strong>
      ${quote?.change!=null ? `<small data-trend="${quote.change<0 ? "down" : "up"}" dir="ltr">${localizedNumber(Math.abs(quote.change),2)}% ${quote.change<0 ? "↓" : "↑"}</small>` : ""}
      ${quote?.delayed ? `<small class="desk-market-delayed">${bilingual("Delayed","با تأخیر")}</small>` : ""}</div>
      ${c.priceEditing ? `<button type="button" class="desk-price-remove" data-desk-action="remove-price" data-symbol="${esc(symbol)}" aria-label="${t("Delete")} · ${esc(label)}">×</button>` : ""}</li>`;
  }).join("")}</ul>${!c.marketData ? `<p class="desk-status">${bilingual("Prices unavailable","قیمت‌ها در دسترس نیستند")}</p>` : ""}`;
}
