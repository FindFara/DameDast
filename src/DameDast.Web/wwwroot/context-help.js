import { t } from './i18n.js';
import { escapeHtml } from './finance.js';

export function contextHelp(content, { label = t('More info'), html = false } = {}) {
  if (!content) return '';
  return `<span class="context-help"><button type="button" class="context-help-button" data-context-help aria-label="${escapeHtml(label)}" title="${escapeHtml(label)}"><span aria-hidden="true">!</span></button><template data-context-help-content>${html ? content : escapeHtml(content)}</template></span>`;
}

export function installContextHelp(root, open) {
  const click = event => {
    const button = event.target.closest?.('button[data-context-help]');
    if (!button || button.disabled) return;
    const source = button.closest('.context-help')?.querySelector('template[data-context-help-content]');
    if (!source) return;
    event.preventDefault();
    event.stopPropagation();
    open(button.getAttribute('aria-label'), source.innerHTML);
  };
  root.addEventListener('click', click, true);
  return () => root.removeEventListener('click', click, true);
}
