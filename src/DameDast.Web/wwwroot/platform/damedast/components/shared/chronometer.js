export function preciseStopwatchText(milliseconds) {
 const total=Math.max(0,Math.floor(milliseconds/10)),hundredths=total%100,seconds=Math.floor(total/100)%60,minutes=Math.floor(total/6000)%60,hours=Math.floor(total/360000);
 const pad=value=>String(value).padStart(2,"0");
 return (hours ? pad(hours)+":" : "")+pad(minutes)+":"+pad(seconds)+"."+pad(hundredths);
}
const controlPaths = {
 play:'<path d="m9 5 11 7-11 7Z"/>',
 pause:'<path d="M8 5v14M16 5v14"/>',
 reset:'<path d="M3 11a9 9 0 1 1 3 8M3 4v7h7"/>',
 lap:'<path d="M5 21V4m0 1c5-5 9 5 14 0v10c-5 5-9-5-14 0"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 check:'<path d="m5 12 4 4L19 6"/>',
 back:'<path d="m14 5-7 7 7 7"/>',
 timer:'<circle cx="12" cy="14" r="8"/><path d="M12 10v4l3 2M9 2h6m-3 0v4M18 5l2 2"/>',
};
export const clockIcon = name => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${controlPaths[name] || controlPaths.timer}</svg>`;
export const clockControl = (action,label,icon,attributes="") => `<button type="button" data-clock-action="${action}" aria-label="${label}" title="${label}" ${attributes}>${clockIcon(icon)}</button>`;
