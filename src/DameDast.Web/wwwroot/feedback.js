import { t } from "./i18n.js";

let hideTimer, closeTimer;
const watchedDocuments = new WeakSet();
const watchedDialogs = new WeakSet();

function placeFeedback(toast) {
  const owner = toast.ownerDocument;
  const host = [...owner.querySelectorAll("dialog[open]")].at(-1) || owner.body;
  if (toast.parentElement !== host) host.append(toast);
  if (host !== owner.body && !watchedDialogs.has(host)) {
    watchedDialogs.add(host);
    host.addEventListener("close", () => {
      if (toast.classList.contains("visible")) placeFeedback(toast);
      else owner.body.append(toast);
    });
  }
  revealFeedback(toast);
}

function revealFeedback(toast) {
  if (typeof toast.showPopover !== "function") return;
  if (toast.matches(":popover-open")) toast.hidePopover();
  toast.showPopover();
}

export function dismissFeedback(toast = globalThis.document?.getElementById("toast")) {
  clearTimeout(hideTimer);
  clearTimeout(closeTimer);
  if (!toast) return;
  toast.classList.remove("visible");
  closeTimer = setTimeout(() => {
    if (typeof toast.hidePopover === "function" && toast.matches(":popover-open")) toast.hidePopover();
    toast.replaceChildren();
  }, 220);
}

// One top-layer surface also stays visible while a modal editor is open.
export function showFeedback(text, { type = "success", duration = type === "error" ? 5000 : 3500 } = {}) {
  if (type !== "error" || !text || !globalThis.document?.body) return;
  if (!watchedDocuments.has(document)) {
    watchedDocuments.add(document);
    document.addEventListener("toggle", event => {
      if (event.target.tagName !== "DIALOG" || !event.target.open) return;
      const current = document.getElementById("toast");
      if (current?.classList.contains("visible")) placeFeedback(current);
    }, true);
  }
  clearTimeout(hideTimer);
  clearTimeout(closeTimer);
  let toast = document.getElementById("toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "toast";
    document.body.append(toast);
  }
  toast.setAttribute("popover", "manual");
  toast.setAttribute("role", type === "error" ? "alert" : "status");
  toast.setAttribute("aria-atomic", "true");
  toast.dataset.type = type;
  toast.style.setProperty("--feedback-duration", `${duration}ms`);
  toast.innerHTML = `<span class="feedback-timer" aria-hidden="true"><svg viewBox="0 0 36 36"><circle class="feedback-track" cx="18" cy="18" r="15"/><circle class="feedback-progress" cx="18" cy="18" r="15" pathLength="100"/></svg><span>${type === "error" ? "!" : type === "info" ? "i" : "✓"}</span></span><span class="feedback-message" dir="auto"></span><button type="button" class="feedback-close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M6 18 18 6"/></svg></button>`;
  toast.querySelector(".feedback-message").textContent = text;
  const close = toast.querySelector(".feedback-close");
  close.setAttribute("aria-label", t("Close"));
  close.onclick = () => dismissFeedback(toast);
  placeFeedback(toast);
  toast.classList.add("visible");
  if (typeof toast.animate === "function" && !globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches)
    toast.animate([{ opacity: 0, transform: "translate(-50%, -18px)" }, { opacity: 1, transform: "translate(-50%, 0)" }], { duration: 220, easing: "ease-out" });
  hideTimer = setTimeout(() => dismissFeedback(toast), duration);
  hideTimer?.unref?.();
}
