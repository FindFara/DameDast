import { t } from "./i18n.js";

export function createLauncher(page='') {
  const extra = page === 'assets' ? `<button type="button" class="fan-action" data-quick-create="connected-read" aria-label="${t('Receive from extension')}" data-fan-label="${t('Receive from extension')}" title="${t('Receive from extension')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4V3a3 3 0 0 1 6 0v1h4v16H4V4h5Z"/><path d="M12 9v7m-3-3 3 3 3-3"/></svg></button>` : ['notes','overview'].includes(page) ? `<button type="button" class="fan-action" data-quick-create="note" aria-label="${t('New note')}" title="${t('New note')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9Z"/><path d="M14 3v6h6M8 13h8M8 17h5"/></svg></button>` : '';
  return `<div class="create-launcher create-launcher-floating" hidden><button type="button" id="mobile-add" class="primary" aria-label="${t("Create")}" data-create-toggle aria-expanded="false" aria-controls="quick-create-menu"><svg class="create-plus" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button><div class="create-fan" id="quick-create-menu" role="toolbar" aria-label="${t("Quick actions")}" hidden><div id="page-toolbar-actions" hidden></div>${extra}</div></div>`;
}

export class CreateMenuController {
  constructor(callbacks) {
    this.callbacks = callbacks;
    document.addEventListener("click", (event) => this.click(event));
    document.addEventListener("keydown", (event) => this.keyDown(event));
    window.addEventListener("hashchange", () => this.close());
    document.addEventListener('damedast:close-create',()=>this.close());
    document.addEventListener('focusin',event=>{if(this.root&&!this.root.contains(event.target)&&!event.target.closest?.('dialog,[popover],[role="dialog"]'))this.close();});
  }
  close(restoreFocus = false) {
    if (!this.root) return;
    this.root.querySelector("[data-create-toggle]").setAttribute("aria-expanded", "false");
    this.root.querySelector(".create-fan").hidden = true;
    if (restoreFocus) this.root.querySelector("[data-create-toggle]").focus();
    this.root = null;
  }
  click(event) {
    const trigger = event.target.closest("[data-create-toggle]");
    if (trigger) {
      const wasOpen = trigger.getAttribute("aria-expanded") === "true";
      this.close();
      if (!wasOpen) {
        this.root = trigger.closest(".create-launcher");
        trigger.setAttribute("aria-expanded", "true");
        this.root.querySelector(".create-fan").hidden = false;
        this.root.querySelector(".fan-action:not(:disabled)")?.focus();
      }
      return;
    }
    const choice = event.target.closest("[data-quick-create]");
    if (choice) {
      this.close();
      this.callbacks.create(choice.dataset.quickCreate);
      return;
    }
    const command = event.target.closest('.fan-action');
    if (command && this.root?.contains(command) && !command.matches('[data-select-trigger],[aria-pressed]')) this.close();
    if (this.root && !this.root.contains(event.target)) this.close();
  }
  keyDown(event) {
    if (!this.root) return;
    if(event.defaultPrevented)return;
    if (event.key === "Escape") {
      if(document.querySelector('dialog[open],.unified-select-popup:not([hidden]),.solar-date-picker:not([hidden])'))return;
      event.preventDefault();
      this.close(true);
    } else if (["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp", "Home", "End"].includes(event.key)) {
      const items = [...this.root.querySelectorAll(".fan-action:not(:disabled)")];
      if(!items.includes(document.activeElement))return;
      event.preventDefault();
      const index = items.indexOf(document.activeElement);
      const next = event.key === "Home" ? 0 : event.key === "End" ? items.length - 1
        : (index + (["ArrowLeft", "ArrowUp"].includes(event.key) ? -1 : 1) + items.length) % items.length;
      items[next].focus();
    }
  }
}
