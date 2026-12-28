import { getLanguage, t } from "../../i18n.js";

export const bilingual = (english, persian) => getLanguage() === "fa" ? persian : english;
export const productName = definition => bilingual(definition.displayName, definition.persianName);
export const productDescription = definition => bilingual(definition.description, definition.persianDescription);

const translations = {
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




