import { t } from './i18n.js';
import { closeIcon } from './ui-icons.js';

const categories = [['crypto','Crypto'],['metals','Metals'],['fx','Currencies'],['funds','Funds'],['stocks','Stocks'],['other','Other']];

export function marketRequestMarkup(authenticated) {
  return `<form><div class="dialog-heading"><h2 id="market-request-title">${t('Request an instrument')}</h2><button type="button" class="icon-button" data-request-close aria-label="${t('Close')}">${closeIcon}</button></div>
    <label class="field">${t('Instrument name or symbol')}<input name="symbol" dir="auto" minlength="1" maxlength="120" required></label>
    <label class="field">${t('Market categories')}<select name="category" required>${categories.map(([key,label])=>`<option value="${key}">${t(label)}</option>`).join('')}</select></label>
    <label class="field">${t('Request details (optional)')}<textarea name="details" dir="auto" maxlength="1000"></textarea></label>
    ${authenticated ? '' : `<p class="small-note">${t('Sign in to request an instrument.')}</p>`}
    <p class="form-error" role="alert"></p><div class="dialog-actions"><button type="button" class="secondary" data-request-close>${t('Cancel')}</button>
    ${authenticated ? `<button type="submit" class="primary">${t('Submit request')}</button>` : `<button type="button" class="primary" data-request-login>${t('Sign in')}</button>`}</div></form>`;
}

export async function sendMarketRequest(input, send) {
  let response;
  try { response = await send(input); }
  catch { throw Error('Could not submit the instrument request. Try again.'); }
  if (!response.ok) {
    if (response.status === 401) throw Error('Sign in to request an instrument.');
    if (response.status === 429) throw Error('Too many requests. Try again later.');
    let error;
    try { error = (await response.json()).error; } catch {}
    throw Error(error || 'Could not submit the instrument request. Try again.');
  }
  // A static fallback may return HTML with HTTP 200. Only an API receipt confirms delivery.
  let receipt;
  try { receipt = await response.json(); } catch {}
  if (!receipt || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(receipt.id || ''))
    throw Error('Could not submit the instrument request. Try again.');
  return receipt;
}

export function openMarketRequest({session,send,login}) {
  let dialog = document.querySelector('#market-request-dialog');
  if (dialog?.open) return;
  if (!dialog) {
    dialog = document.createElement('dialog');
    dialog.id = 'market-request-dialog';
    dialog.setAttribute('aria-labelledby','market-request-title');
    document.body.append(dialog);
  }
  dialog.innerHTML = marketRequestMarkup(session.authenticated);
  dialog.querySelectorAll('[data-request-close]').forEach(button=>button.onclick=()=>dialog.close());
  const loginButton=dialog.querySelector('[data-request-login]');
  if (loginButton) loginButton.onclick=()=>{dialog.close();void login();};
  const form=dialog.querySelector('form');
  let busy=false;
  form.onsubmit=async event=>{
    event.preventDefault();
    if (busy || !session.authenticated) return;
    busy=true;
    const button=form.querySelector('[type="submit"]'), error=form.querySelector('.form-error');
    button.disabled=true;error.textContent='';
    const data=new FormData(form);
    try {
      await sendMarketRequest({symbol:String(data.get('symbol') || '').trim(),category:data.get('category'),details:String(data.get('details') || '').trim()},send);
      if (form.isConnected) dialog.close();
    } catch (failure) {
      error.textContent=t(failure.message || 'Could not submit the instrument request. Try again.');
    } finally {busy=false;button.disabled=false;}
  };
  dialog.showModal();
}
