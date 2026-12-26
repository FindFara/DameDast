export function preciseStopwatchText(milliseconds) {
 const total=Math.max(0,Math.floor(milliseconds/10)),hundredths=total%100,seconds=Math.floor(total/100)%60,minutes=Math.floor(total/6000)%60,hours=Math.floor(total/360000);
 const pad=value=>String(value).padStart(2,"0");
 return (hours ? pad(hours)+":" : "")+pad(minutes)+":"+pad(seconds)+"."+pad(hundredths);
}
