import "./theme.js";
import {workbenchUrl} from './shared/newtab.js';
const setup=document.querySelector('#newtab-setup');
async function openWorkbench() {
  try {
    const {target}=globalThis.chrome?.storage?.local?await chrome.storage.local.get('target'):{};
    const url=workbenchUrl(target);
    if(url){location.replace(url);return;}
  } catch {}
  setup.hidden=false;
}
document.querySelector('#retry-workbench').onclick=()=>void openWorkbench();
void openWorkbench();
