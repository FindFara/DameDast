import { escapeHtml as esc } from "../../finance.js";
import { workspaceIcon } from "./workspace-icons.js";
const sharedIcons=Object.freeze({'+':'plus','＋':'plus','⋯':'more','…':'more',plus:'plus',more:'more'});
// Components opt in to controls; shared glyphs keep add/more icons consistent.
export const widgetButton=(label,action,symbol)=>`<button type="button" class="platform-icon desk-icon-control" data-desk-action="${esc(action)}" aria-label="${esc(label)}" title="${esc(label)}">${Object.hasOwn(sharedIcons,symbol)?workspaceIcon(sharedIcons[symbol]):symbol}</button>`;
export const widgetControls=(buttons=[])=>buttons.length?`<div class="widget-chrome">${buttons.join('')}</div>`:'';
