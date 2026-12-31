import { escapeHtml as esc } from "../../../finance.js";
import { localizedNumber } from "../../../i18n.js";
import { deskMarketQuote, marketMark, defaultMarketSymbols, marketChoices, groupMarketSymbols } from "../../../desk-markets.js";
import { instruments } from "../../../market-catalog.js";
import { bilingual } from "../../shared/text.js";
import { workspaceIcon } from "../../shared/workspace-icons.js";
import { widgetButton as btn } from "../../shared/widget-button.js";

export function priceRowsMarkup(c={}) {
 const selectedItems=[...new Set(c.marketSymbols || defaultMarketSymbols)].map(symbol=>instruments.find(item=>item.symbol===symbol)).filter(Boolean);
 const row=item=>{
  const {symbol}=item,quote=deskMarketQuote(symbol,c.marketData,c.now),unit=quote?.unit || (item.unit.startsWith('USD')?'USD':'toman');
  const detail=item.nameFa+' · '+(unit==='USD'?'دلار':'تومان');
  return `<li data-market-symbol="${esc(symbol)}"><div class="desk-market-identity"><span class="desk-market-mark">${marketMark(symbol)}</span><span class="desk-market-name"><b dir="ltr" lang="en" title="${esc(item.name)}">${esc(symbol)}</b><small dir="rtl" lang="fa" title="${esc(detail)}">${esc(detail)}</small></span></div><div class="desk-price-value"><strong dir="ltr">${quote?localizedNumber(quote.price):'—'}</strong>${quote?.change!=null?`<small data-trend="${quote.change<0?'down':'up'}" dir="ltr">${localizedNumber(Math.abs(quote.change),2)}% ${quote.change<0?'↓':'↑'}</small>`:''}${quote?.delayed?`<small class="desk-market-delayed">${bilingual('Delayed','با تأخیر')}</small>`:''}</div></li>`;
 };
 return selectedItems.length ? `<ul class="desk-prices">${selectedItems.map(row).join('')}</ul>` : `<div class="prices-empty">${workspaceIcon('market')}<strong>${bilingual('No currencies selected','هنوز ارزی انتخاب نکردی')}</strong><span>${bilingual('Choose currencies from the menu above.','از منوی بالا ارزهای دلخواهت را انتخاب کن.')}</span></div>`;
}

export default function pricesMarkup(c={}) {
 const selected=c.marketSymbols || defaultMarketSymbols,menuId="prices-menu-"+(c.widgetId||"preview");
 return `<section class="desk-prices-widget" data-price-widget data-desk-id="${esc(c.widgetId||'')}"><header class="prices-heading"><strong>${esc(c.widgetConfiguration?.title || bilingual('Markets','ویجت ارز'))}</strong><div class="prices-heading-actions"><details class="prices-menu"><summary class="desk-icon-control" aria-label="${bilingual('Manage currencies','مدیریت ارزها')}" title="${bilingual('Manage currencies','مدیریت ارزها')}">${workspaceIcon('more')}</summary><form class="prices-dropdown" data-price-form popover="manual" id="${esc(menuId)}" role="dialog" aria-label="${bilingual('Choose currencies','انتخاب ارزها')}"><label class="prices-search">${workspaceIcon('search')}<input type="search" data-price-search autocomplete="off" placeholder="${bilingual('Name or symbol','نام یا نماد ارز')}" aria-label="${bilingual('Search currencies','جست‌وجوی ارزها')}"></label><div class="prices-choices">${groupMarketSymbols(marketChoices).map(group=>`<fieldset data-price-option-group><legend>${bilingual(group.english,group.persian)}</legend>${group.items.map(item=>`<label class="prices-choice" data-price-search-text="${esc(item.symbol+' '+item.name+' '+item.nameFa)}"><input type="checkbox" name="symbols" value="${esc(item.symbol)}" ${selected.includes(item.symbol)?'checked':''}>${marketMark(item.symbol)}<span>${esc(item.nameFa)}<small dir="ltr">${esc(item.symbol)}</small></span></label>`).join('')}</fieldset>`).join('')}</div><p data-price-no-results hidden>${bilingual('No matches','موردی پیدا نشد')}</p><footer><button type="button" data-price-clear>${bilingual('Clear selection','پاک کردن انتخاب‌ها')}</button><button type="submit">${bilingual('Save','ذخیره')}</button></footer><span class="prices-menu-error" data-price-error role="alert"></span></form></details>${btn(bilingual('Add currency','افزودن ارز'),'open-price-menu','plus').replace('data-desk-action="open-price-menu"','data-price-open aria-expanded="false" aria-controls="' + esc(menuId) + '"')}</div></header><div class="prices-groups">${priceRowsMarkup(c)}</div></section>`;
}
