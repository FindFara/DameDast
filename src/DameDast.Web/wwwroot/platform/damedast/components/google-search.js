import { googleServiceIcon } from "../../../google-services.js";
import { bilingual } from "../../shared/text.js";

export default function googleSearch(){
 const label=bilingual('Search Google','جست‌وجو در گوگل');
 return `<form class="desk-google-search" data-platform-web-search role="search" aria-label="${label}">
  <button type="submit" aria-label="${label}">${googleServiceIcon('google')}</button>
  <input type="search" name="query" maxlength="2000" autocomplete="off" dir="auto" aria-label="${label}" placeholder="${label}">
 </form>`;
}
