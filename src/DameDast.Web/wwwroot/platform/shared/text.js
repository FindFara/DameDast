import { getLanguage, t } from "../../i18n.js";
import { moduleConfig } from "./module-config.js";

export const bilingual = (english, persian) => getLanguage() === "fa" ? persian : english;
export const productName = definition => {
  const title = moduleConfig(definition.key)?.title;
  return title ? bilingual(...title) : bilingual(definition.displayName, definition.persianName);
};
export const productDescription = definition => bilingual(definition.description, definition.persianDescription);

const translations = {
  "Google search":"جست‌وجوی گوگل", "Search Google with Enter":"جست‌وجو در گوگل با Enter",
  "Random number":"عدد تصادفی", "Generate an integer in a range":"ساخت عدد صحیح در بازهٔ دلخواه",
  "Password generator":"سازندهٔ رمز عبور", "Generate a password with character options":"ساخت رمز با طول و نویسه‌های دلخواه",
  "UUID generator":"سازندهٔ UUID", "Generate random UUID v4 identifiers":"ساخت شناسه‌های تصادفی UUID v4",
  "JWT decoder":"خواندن محتوای JWT", "Read JWT header and payload":"نمایش Header و Payload بدون بررسی امضا",
  "Network": "شبکه", "Network connection": "وضعیت اتصال شبکه",
  "Clock": "ساعت",
  "Persian day calendar": "روزشمار شمسی", "Gregorian day calendar": "روزشمار میلادی",
  "Dot matrix clock": "ساعت نقطه‌ای", "Digital clock with seconds": "ساعت دیجیتال ثانیه‌دار",
  "Analog clock": "ساعت عقربه‌ای", "Simple digital clock": "ساعت دیجیتال ساده",
  "Tall digital clock": "ساعت دیجیتال باریک", "Flip clock": "ساعت ورق‌زن",
  "Stopwatch": "استاپ‌واچ", "Timer": "تایمر",
  "Gregorian calendar": "تقویم میلادی",
  "Time and weather": "ساعت و آب‌وهوا", "Persian calendar": "تقویم شمسی", "Everyday tools": "ابزارهای روزمره",
  "Quick links": "پیوندهای سریع", "Bookmarks": "نشانک‌ها", "Net worth": "خالص دارایی",
  "Monthly income": "درآمد ماه", "Monthly expenses": "هزینه‌های ماه", "Habits": "عادت‌ها", "Cash flow": "جریان نقدی", "Recent transactions": "تراکنش‌های اخیر",
  "Daily progress": "پیشرفت روزانه", "Routine check-in": "ثبت روزبه‌روز", "Routine progress": "پیشرفت روتین‌ها",
  "Routine streak": "استمرار روتین‌ها", "Daily words": "لغت‌های امروز", "Flashcards": "فلش‌کارت",
  "Vocabulary review": "مرور لغت", "Grammar": "گرامر", "Learning progress": "پیشرفت یادگیری",
  "Study calendar": "تقویم مطالعه", "Investments": "سرمایه‌گذاری", "RoozBeRooz": "روزبه‌روز"
};
export const platformText = label => getLanguage() === "fa" && Object.hasOwn(translations, label) ? translations[label] : t(label);




