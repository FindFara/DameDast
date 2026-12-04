export const validDirection=value=>['auto','rtl','ltr'].includes(value);
export const textDirection=(value,fallback='auto')=>validDirection(value)?value:fallback;
export function directionShortcut(event,onChange) {
 if(!event.ctrlKey||!event.shiftKey||!['ShiftLeft','ShiftRight'].includes(event.code)&&event.key!=='Shift')return false;
 const input=event.target.closest?.('textarea,input:not([type]),input[type=text],[contenteditable=true]');
 if(!input||input.readOnly||input.disabled)return false;
 event.preventDefault();
 input.dir=event.code==='ShiftRight'||event.location===2?'rtl':'ltr';
 onChange(input);return true;
}
