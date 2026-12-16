import { isTheme, resolveTheme } from "./themes.js";
const readPreference = (name, fallback) => {
  try {
    return globalThis.localStorage?.getItem(name) || fallback;
  } catch {
    return fallback;
  }
};
let language = readPreference("damdast-language", "fa");
let digits = readPreference("damdast-digits", "auto");
if(!["auto","fa","en"].includes(digits))digits="auto";
let theme = readPreference("damdast-theme", "white-green");
if (!["en", "fa"].includes(language)) language = "fa";
theme = resolveTheme(theme, !!globalThis.matchMedia?.("(prefers-color-scheme: dark)").matches).id;

export const getLanguage = () => language;
export const getTheme = () => theme;
export const getDigitStyle = () => digits;
export const getNumberLanguage = (fallback=language) => digits==='auto'?fallback:digits;
export const numberingSystem = () => getNumberLanguage()==='fa'?'arabext':'latn';
export const numberLocale = (base=language==='fa'?'fa-IR':'en-US') => new Intl.Locale(base,{numberingSystem:numberingSystem()}).toString();
export function setDigitStyle(value){if(!['auto','fa','en'].includes(value))return;digits=value;try{globalThis.localStorage?.setItem('damdast-digits',value);}catch{}}

export const isRtl = () => language === "fa";
export const locale = (gregorian = false) =>
  numberLocale(language === "fa" ? "fa-IR-u-ca-persian" : "en-US-u-ca-persian");
export function setLanguage(value) {
  if (!["en", "fa"].includes(value)) return;
  language = value;
  try {
    globalThis.localStorage?.setItem("damdast-language", value);
  } catch {}
  applyPreferences();
}
export function setTheme(value) {
  if (!isTheme(value)) return;
  theme = resolveTheme(value, !!globalThis.matchMedia?.("(prefers-color-scheme: dark)").matches).id;
  try {
    globalThis.localStorage?.setItem("damdast-theme", theme);
  } catch {}
  applyPreferences();
}
const palette = () => resolveTheme(theme, !!globalThis.matchMedia?.("(prefers-color-scheme: dark)").matches);
export const effectiveTheme = () => palette().mode;
export const themeBackground = () => palette().background;
export function applyPreferences() {
  if (!globalThis.document) return;
  document.documentElement.lang = language;
  document.documentElement.dir = isRtl() ? "rtl" : "ltr";
  document.documentElement.dataset.theme = effectiveTheme();
  document.documentElement.dataset.palette = palette().id;
  document.documentElement.style.colorScheme = effectiveTheme();
  // Clear overrides left by older cached appearance scripts.
  document.documentElement.style.removeProperty?.("--bg");
  document.documentElement.style.removeProperty?.("--app-background-ink");
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute(
      "content",
      themeBackground(),
    );
  document.title = isRtl()
    ? "دمِ دست"
    : "DameDast";
}
const fa = {
  "Follow-ups": "پیگیری‌ها",
  "Checks": "بررسی‌ها",
  "Review task": "بررسی کار",
  "Review budget": "بررسی بودجه",
  "Days of the week": "روزهای هفته",
  "Choose at least one weekday.": "حداقل یک روز هفته را انتخاب کن.",
  "Hygge": "کنج دنج",
  "Search components": "جست‌وجوی کامپوننت‌ها",
  "No components found": "کامپوننتی پیدا نشد",
  "Arrange components": "چیدمان کامپوننت‌ها",
  "Drag the handle to move a component. Pull its edge to resize it.": "دستگیرهٔ کامپوننت را برای جابه‌جایی بکشید. برای تغییر اندازه، لبهٔ آن را بکشید.",
  "Remove this component?": "این کامپوننت حذف شود؟",
  "This removes the component from your workbench. Its records stay in the app.": "کامپوننت از میزکار حذف می‌شود و اطلاعاتش در برنامه می‌ماند.",
  "Dark & pastel green": "دارک سبز پاستیلی",
  "Matte dark & blue": "دارک مات آبی",
  "White & pastel yellow": "سفید زرد پاستیلی",
  "Matte white & green": "سفید مات سبز",
  "Choose a two-color theme, then save.": "تم دورنگ را انتخاب و ذخیره کن.",
  "Matte dark blue": "دارک آبی مات",
  "Gray & yellow": "خاکستری زرد",
  "White & yellow": "سفید زرد",
  "Choose an app palette, or follow your device.": "تم برنامه را انتخاب کن یا با دستگاه هماهنگ نگه دار.",
  "Learning hub": "آموزش",
  "Enter at least one title.": "حداقل یک عنوان بنویس.",
  "Enter up to 120 characters per title.": "هر عنوان حداکثر ۱۲۰ کاراکتر باشد.",
  "Learning activities": "فعالیت‌های یادگیری",
  "Personal development": "توسعهٔ فردی",
  "Exercise": "ورزش",
  "Workout programs": "برنامه‌های بدنسازی",
  "New workout program": "برنامهٔ بدنسازی جدید",
  "Stopwatch & timer": "استاپ‌واچ و تایمر",
  "Weight plan": "برنامهٔ وزنی",
  "Weight goal": "وزن هدف",
  "Record weight": "ثبت وزن",
  "Target date": "تاریخ هدف",
  "Enter a program title and notes under 20000 characters.": "عنوان و متن برنامه را وارد کن.",
  "Enter a valid date and weight from 0.1 to 500 kg.": "تاریخ و وزن معتبر وارد کن.",
  "This date already has a weight entry or goal. Edit it instead.": "وزن این روز یا هدف قبلاً ثبت شده؛ همان را ویرایش کن.",
  "Enter a timer from 1 second to 24 hours.": "زمانی بین یک ثانیه تا ۲۴ ساعت وارد کن.",
  "Weekly plan": "برنامهٔ هفته",
  "Week beginning": "هفتهٔ شروع",
  "Personal study": "مطالعه",
  "Exercise log": "روزهای تمرین",
  "New activity": "فعالیت جدید",
  "Enter a title, date and duration from 0 to 1440 minutes.": "موضوع، تاریخ و زمان معتبر وارد کن.",
  "Future activities cannot be completed yet.": "انجام فعالیت آینده را نمی‌توان ثبت کرد.",
  "Choose an existing lesson.": "جزوهٔ موجود را انتخاب کن.",
  "Page actions":"ابزارهای این صفحه",
  "Grid":"شبکه‌ای",
  "List":"فهرستی",
  "Each reminder follows its displayed time zone. Push reminders need your .NET server and notification permission.":"زمان هر یادآور بر اساس منطقهٔ زمانی همان یادآور است. اعلان پس‌زمینه به سرور دات‌نت و مجوز اعلان نیاز دارد.",
  "Linked note":"یادداشت مرتبط",
  "Notes settings":"تنظیمات یادداشت‌ها",
  "Default notes view":"نمای پیش‌فرض یادداشت‌ها",
  "Choose the initial layout for your notes.":"نمای نمایش یادداشت‌ها را انتخاب کنید.",
  "Text link previews":"پیش‌نمایش متنی لینک‌ها",
  "Show a compact text preview for links in notes.":"خلاصهٔ متنی لینک‌ها را در کارت یادداشت نشان بده.",
  "Sign in with Google": "ورود با گوگل",
  "My workspace": "فضای شخصی من",
  "Account": "حساب کاربری",
  "Sample data": "دادهٔ نمونه",
  "Sign-in unavailable.": "ورود در دسترس نیست.",
  "Google sign-in is temporarily unavailable. Please try again later.": "ورود با گوگل فعلاً در دسترس نیست؛ کمی بعد دوباره امتحان کن.",
  "Google sign-in failed. Please try again.": "ورود با گوگل انجام نشد؛ دوباره امتحان کن.",
  "The signed-in account has changed. Reload to continue.": "حساب کاربری تغییر کرده؛ برای ادامه صفحه را دوباره باز کن.",
  "Indigo blue": "آبی نیلی",
  "Canary yellow": "زرد قناری",
  "Red": "قرمز",
  "Matte white": "سفید مات",
  "Matte black": "مشکی مات",
  "App background": "پس‌زمینهٔ اصلی برنامه",
  "Changes the background of every page, including the workbench.": "رنگ زمینهٔ تمام صفحه‌ها، از جمله میز کار، را تغییر می‌دهد.",
  "Use theme background": "استفاده از زمینهٔ پوسته",
  "Enter a valid component size.": "اندازهٔ معتبر برای کامپوننت انتخاب کن.",
  "Not enough room for this component.": "فضای کافی برای این کامپوننت وجود ندارد.",
  "Enable editing to arrange components and change their size.": "ویرایش را برای چیدن کامپوننت‌ها و تغییر اندازهٔ آن‌ها روشن کن.",

  "Google search": "جست‌وجوی گوگل",
  "App shortcut": "میان‌بر برنامه",
  "Destination": "مقصد",
  "Finish editing": "پایان ویرایش",
  "Happy dog. Change mood.": "سگ خوشحال است؛ تغییر حالت",
  "Sad dog. Change mood.": "سگ ناراحت است؛ تغییر حالت",
  "Angry dog. Change mood.": "سگ عصبانی است؛ تغییر حالت",
  "Enable editing to arrange and add components. Sizes are set automatically.": "ویرایش را برای چیدن و افزودن کامپوننت‌ها روشن کن. اندازه‌ها خودکار تعیین می‌شوند.",
  "You can add up to 72 components.": "می‌توانی تا ۷۲ کامپوننت اضافه کنی.",

  "Dog": "سگ",
  "Send pet home": "برو خانه",
  "Call pet outside": "پت را صدا بزن",
  "Group": "گروه",
  "All groups": "همهٔ گروه‌ها",
  "Uncategorized": "بدون گروه",
  "Minimum amount": "از مبلغ",
  "Maximum amount": "تا مبلغ",
  "From date": "از تاریخ",
  "To date": "تا تاریخ",
  "No limit": "بدون محدودیت",
  "Apply filters": "اعمال فیلتر",
  "Clear filters": "پاک‌کردن فیلترها",
  "Enter a valid amount range.": "بازهٔ مبلغ معتبر وارد کن.",
  "Minimum amount must not exceed maximum amount.": "مبلغ شروع نباید بیشتر از مبلغ پایان باشد.",
  "Start date must not follow end date.": "تاریخ شروع نباید بعد از تاریخ پایان باشد.",
  "Check Authentication:Google in appsettings.json, restart the app, and register the exact callback URL shown in Settings.": "بخش Authentication:Google را در appsettings.json بررسی کن، برنامه را دوباره اجرا کن و آدرس بازگشت تنظیمات را دقیقاً در گوگل ثبت کن.",
  "Cannot reach the local app server. Start the app and try again.": "اتصال به سرور برنامه برقرار نشد. برنامه را اجرا کن و دوباره تلاش کن.",
  "After changing appsettings.json, stop and restart the app. Register the callback under Authorized redirect URIs, not only JavaScript origins.": "بعد از تغییر appsettings.json برنامه را متوقف و دوباره اجرا کن. آدرس بازگشت باید در Authorized redirect URIs ثبت شود؛ ثبت در JavaScript origins کافی نیست.",
  "Missing settings": "تنظیمات پیدا نشده",
  "Check Google sign-in status": "بررسی وضعیت ورود گوگل",
  "Google sign-in could not verify its browser cookie. Use the same localhost address throughout sign-in, allow cookies, and try again.": "کوکی ورود تأیید نشد. در تمام مراحل از همان آدرس localhost استفاده کن، کوکی‌ها را مجاز کن و دوباره تلاش کن.",
  "Google sign-in was cancelled or this account is not an OAuth test user.": "ورود لغو شده یا این حساب در فهرست کاربران آزمایشی گوگل نیست.",
  "Google rejected the client credentials. Check the Web application client in Google Cloud and restart the app.": "گوگل کلیدهای برنامه را نپذیرفت. کلاینت Web application را بررسی و برنامه را دوباره اجرا کن.",
  "Google sign-in failed. Check the exact callback URL in Settings and the OAuth test users in Google Cloud.": "ورود گوگل انجام نشد. آدرس بازگشت تنظیمات و فهرست کاربران آزمایشی گوگل را بررسی کن.",

  "Walks around your workbench": "در میز کار قدم می‌زند",
  "Pause walking": "توقف گردش",
  "Resume walking": "ادامهٔ گردش",
  "Resting": "در حال استراحت",
  "Transactions by category": "تراکنش‌ها بر اساس دسته‌بندی",
  "Pin menu": "پین کردن منو",
  "Unpin menu": "برداشتن پین",
  "Pinned menus": "منوهای پین‌شده",
  "Search options": "جست‌وجو در گزینه‌ها",
  "Choose an option": "انتخاب گزینه",
  "No matching options": "گزینه‌ای پیدا نشد",
  "Local holiday calendar": "تقویم تعطیلات داخلی",
  "Available through": "تا سال",
  "Future lunar holidays are estimates and may shift by one day.": "تعطیلات قمری آینده برآوردی‌اند و ممکن است یک روز جابه‌جا شوند.",

  Overview: "داشبورد",
  Transactions: "تراکنش‌ها",
  Accounts: "حساب‌ها",
  Budgets: "بودجه‌ها",
  "Savings goals": "هدف‌ها",
  Installments: "اقساط",
  "Money lent": "طلب‌ها",
  "Locked assets": "دارایی بلوکه",
  Market: "بازار",
  Reports: "گزارش‌ها",
  Settings: "تنظیمات",
  More: "بیشتر",
  Workspace: "فضای من",
  DameDast: "دمِ دست",
  Language: "زبان",
  "Daily essays": "انشاهای روزانه",
  "Lesson notes": "جزوه‌ها",
  "Daily vocabulary": "کلمات روزانه",
  "Practice date": "تاریخ تمرین",
  "Enter a valid language title.": "عنوان معتبر وارد کن.",
  "Choose a Markdown file under 200 KB.": "فایل Markdown با حجم کمتر از ۲۰۰ کیلوبایت انتخاب کن.",
  "Choose a valid language date.": "تاریخ تمرین معتبر انتخاب کن.",
  "This day already has an entry. Open it to edit.": "برای این روز نوشته‌ای وجود دارد؛ همان را ویرایش کن.",
  "Enter up to 30 unique words with their meanings.": "حداکثر ۳۰ کلمهٔ غیرتکراری همراه با معنی وارد کن.",
  "Save the daily words before the essay.": "ابتدا کلمات این روز را ذخیره کن.",
  "The assigned words changed. Reopen the essay.": "کلمات تمرین تغییر کرده‌اند؛ انشا را دوباره باز کن.",
  "Enter an essay under 20000 characters.": "متن انشا را با حداکثر ۲۰۰۰۰ نویسه وارد کن.",
  "Enter the correction for the selected text.": "شکل درست عبارت انتخاب‌شده را وارد کن.",
  "Select a different part of the essay.": "یک عبارت دیگر را در کادر نوشتن انتخاب کن.",
  "Invalid essay corrections.": "اصلاحات انشا معتبر نیست.",
  "Finish or cancel the pending correction first.": "ابتدا اصلاح در حال نوشتن را ثبت یا لغو کن.",
  "Import up to 10 Markdown files at a time.": "هر بار حداکثر ۱۰ فایل Markdown وارد کن.",

  Theme: "ظاهر",
  Light: "روشن",
  Dark: "تیره",
  System: "خودکار",
  "Switch language": "تغییر زبان",
  "Show amounts": "نمایش مبلغ‌ها",
  "Hide amounts": "پنهان کردن مبلغ‌ها",
  "Amount hidden": "مبلغ پنهان است",
  "More options": "بیشتر",
  "Optional": "اختیاری",
  "No date selected": "تاریخ انتخاب نشده",
  "Switch theme": "تغییر ظاهر",
  Menu: "فهرست",
  Close: "بستن",
  Cancel: "انصراف",
  Save: "ذخیره",
  Add: "افزودن",
  Edit: "ویرایش",
  Delete: "حذف",
  Done: "تأیید",
  Back: "بازگشت",
  "Sign in": "ورود با گوگل",
  "Google account": "حساب گوگل",
  "Sign out": "خروج",
  Sync: "همگام‌سازی",
  Syncing: "در حال همگام‌سازی",
  Synced: "همگام شده",
  Local: "روی دستگاه",
  Offline: "آفلاین",
  "Sign in to sync": "برای همگام‌سازی وارد شو",
  Demo: "نمونه",
  "Try demo": "دیدن نمونه",
  "Exit demo": "خروج از نمونه",
  "Demo data": "اطلاعات نمونه",
  "Reset demo": "بازنشانی نمونه",
  "Reset sample data?": "اطلاعات نمونه بازنشانی شود؟",
  "Demo only. Your records stay separate.": "فقط اطلاعات نمونه تغییر می‌کنند.",
  "Sample data refreshed.": "نمونه بازنشانی شد.",
  "Total balance": "موجودی کل",
  Income: "درآمد",
  Spending: "هزینه",
  Expense: "هزینه",
  Transfer: "انتقال",
  "This month": "این ماه",
  toman: "تومان",
  "toman / gram": "تومان / گرم",
  "toman / USD": "تومان / دلار",
  "USD / BTC": "دلار / بیت‌کوین",
  "Cash flow": "درآمد و هزینه",
  "Spending breakdown": "ترکیب هزینه‌ها",
  "Recent transactions": "تراکنش‌های اخیر",
  "View all": "مشاهده همه",
  "View report": "گزارش",
  Manage: "مدیریت",
  Month: "ماه",
  "Reporting month": "ماه گزارش",
  Daily: "روزانه",
  Weekly: "هفتگی",
  Monthly: "ماهانه",
  "Last 7 days": "۷ روز اخیر",
  "Last 7 weeks": "۷ هفته اخیر",
  "Last 6 months": "۶ ماه اخیر",
  "Net cash flow": "خالص جریان پول",
  "Savings rate": "نرخ پس‌انداز",
  "No transactions": "تراکنشی نیست",
  "No expenses": "هزینه‌ای نیست",
  "No budgets": "بودجه‌ای نیست",
  "No goals": "هدفی نیست",
  "No installments": "قسطی نیست",
  "No loans": "طلبی نیست",
  "No locked assets": "دارایی بلوکه‌ای نیست",
  "New transaction": "تراکنش جدید",
  "New account": "حساب جدید",
  "New budget": "بودجه جدید",
  "New goal": "هدف جدید",
  "New installment": "قسط جدید",
  "New loan": "طلب جدید",
  "New locked asset": "دارایی بلوکه جدید",
  Transaction: "تراکنش",
  Account: "حساب",
  Budget: "بودجه",
  Goal: "هدف",
  Installment: "قسط",
  Loan: "طلب",
  "Locked asset": "دارایی بلوکه",
  Description: "شرح",
  Category: "دسته‌بندی",
  Date: "تاریخ",
  Amount: "مبلغ",
  Actions: "عملیات",
  Type: "نوع",
  "Amount (toman)": "مبلغ (تومان)",
  "Account name": "نام حساب",
  Balance: "موجودی حساب",
  "Card number": "شماره کارت",
  "Card number (optional)": "شماره کارت (اختیاری)",
  "No card number": "شماره کارت ثبت نشده",
  "Enter a 16-digit card number.": "شماره کارت را با ۱۶ رقم وارد کن.",
  "Opening balance": "موجودی اولیه",
  "Opening balance (toman)": "موجودی اولیه (تومان)",
  "Account color": "رنگ حساب",
  "From account": "حساب مبدأ",
  "To account": "حساب مقصد",
  Note: "یادداشت",
  "Note (optional)": "یادداشت (اختیاری)",
  "Date (Gregorian)": "تاریخ",
  "Budget month": "ماه بودجه",
  "Limit (toman)": "سقف هزینه (تومان)",
  "Goal name": "نام هدف",
  "Target amount (toman)": "مبلغ هدف (تومان)",
  "Saved so far (toman)": "پس‌انداز فعلی (تومان)",
  "Target date (optional)": "مهلت (اختیاری)",
  Title: "عنوان",
  "First due date": "سررسید اول",
  "Due date": "سررسید",
  "Due date (optional)": "سررسید (اختیاری)",
  "Installment amount (toman)": "مبلغ هر قسط (تومان)",
  "Monthly installments": "تعداد اقساط ماهانه",
  "Remind days before": "یادآوری چند روز قبل",
  "Who borrowed it?": "نام بدهکار",
  "Amount lent (toman)": "مبلغ قرض (تومان)",
  "Returned so far (toman)": "بازپرداخت‌شده (تومان)",
  "Lent on": "تاریخ قرض",
  "Asset name": "نام دارایی",
  "Locked amount (toman)": "مبلغ بلوکه (تومان)",
  "Release date (optional)": "تاریخ آزادسازی (اختیاری)",
  Sage: "سبز",
  Blue: "آبی",
  Lavender: "بنفش",
  Sand: "شنی",
  "Food & drinks": "خوراک",
  Shopping: "خرید",
  Transport: "رفت‌وآمد",
  Home: "خانه",
  Health: "سلامت",
  Leisure: "تفریح",
  Learning: "آموزش",
  Salary: "حقوق",
  "Other income": "درآمد دیگر",
  Other: "سایر",
  "Everyday account": "حساب روزمره",
  "Savings account": "پس‌انداز",
  "Cash wallet": "کیف پول",
  "Monthly salary": "حقوق ماهانه",
  "Weekly groceries": "خرید هفتگی",
  "Getting to work": "رفت‌وآمد",
  "Coffee with friends": "کافه",
  "A little wardrobe refresh": "پوشاک",
  "Monthly rent": "اجاره",
  "Grocery run": "سوپرمارکت",
  "Freelance project": "پروژه آزاد",
  "Monthly savings": "پس‌انداز ماهانه",
  "Monthly living costs": "هزینه‌های ماه",
  "A little escape": "سفر",
  "A new laptop": "لپ‌تاپ",
  "Home deposit loan": "وام ودیعه",
  "Rental deposit": "ودیعه مسکن",
  "Loan collateral": "وثیقه وام",
  "Moving expenses": "هزینه جابه‌جایی",
  "A little help": "قرض شخصی",
  "Held until the rental agreement ends": "تا پایان اجاره",
  "Blocked savings, already excluded from spending accounts":
    "خارج از موجودی قابل خرج",
  Paid: "پرداخت‌شده",
  Unpaid: "پرداخت‌نشده",
  "Mark paid": "پرداخت شد",
  "Mark unpaid": "پرداخت نشده",
  "Total remaining": "جمع مانده",
  "Due this month": "سررسید این ماه",
  Overdue: "عقب‌افتاده",
  "Payment calendar": "فهرست اقساط",
  Reminders: "یادآوری",
  "Enable reminders": "فعال‌سازی اعلان",
  "Due today": "سررسید امروز",
  Settled: "تسویه‌شده",
  "No due date": "بدون سررسید",
  "Still to receive": "طلب باقی‌مانده",
  "Total lent": "کل قرض‌ها",
  Returned: "بازپرداخت‌شده",
  "Record repayment": "ثبت بازپرداخت",
  "Total locked": "کل بلوکه‌شده",
  "Releasing in 30 days": "آزادسازی تا ۳۰ روز",
  "Release date reached": "موعد آزادسازی رسیده",
  "Mark released": "آزاد شد",
  "No release date": "بدون تاریخ آزادسازی",
  "Today’s market": "قیمت‌های روز",
  "18K Gold": "طلای ۱۸ عیار",
  "US Dollar": "دلار",
  "999 Silver": "نقره ۹۹۹",
  Bitcoin: "بیت‌کوین",
  Prices: "قیمت‌ها",
  "Price history": "نمودار قیمت",
  Refresh: "به‌روزرسانی",
  Loading: "در حال دریافت",
  Unavailable: "در دسترس نیست",
  Delayed: "با تأخیر",
  Live: "آخرین نرخ",
  Source: "منبع",
  "As of": "زمان نرخ",
  Updated: "دریافت",
  "No history yet": "تاریخچه‌ای نیست",
  "Collecting intraday quotes": "در حال جمع‌آوری نرخ‌های روز",
  "No market data": "قیمت دریافت نشد",
  "Try again": "تلاش دوباره",
  "Market feed unavailable": "ارتباط با منبع قیمت برقرار نشد.",
  "Historical closes": "قیمت پایانی روزها",
  "Observed quotes": "نرخ‌های ثبت‌شده امروز",
  "Search transactions": "جست‌وجوی تراکنش",
  Search: "جست‌وجو",
  "All types": "همه انواع",
  "Export CSV": "خروجی CSV",
  "Export JSON": "پشتیبان JSON",
  Export: "خروجی",
  Backup: "پشتیبان",
  Download: "دانلود",
  "Install app": "نصب برنامه",
  Device: "دستگاه",
  Connection: "اتصال",
  "Guest data": "اطلاعات مهمان",
  "Import guest data": "انتقال اطلاعات مهمان",
  "Pending changes": "تغییرات ارسال‌نشده",
  "Review pending": "بررسی تغییرات",
  Privacy: "حریم خصوصی",
  Help: "راهنما",
  "About totals": "درباره جمع‌ها",
  Calendar: "تقویم",
  "Gregorian months": "بودجه با ماه میلادی",
  "Persian dates": "نمایش تاریخ شمسی",
  "English dates": "نمایش تاریخ میلادی",
  "No data": "اطلاعاتی نیست",
  "Transfers do not count as spending.": "انتقال بین حساب‌ها هزینه نیست.",
  "Trackers do not change account balances.":
    "ثبت قسط، طلب، هدف و دارایی بلوکه، موجودی حساب را تغییر نمی‌دهد؛ تراکنش مربوط را جدا ثبت کن.",
  "Your data stays on this device until you sign in.":
    "اطلاعات تا زمان ورود با گوگل، روی همین دستگاه است.",
  "Google identifies your account. Financial data stays on your server.":
    "گوگل فقط برای ورود است. اطلاعات مالی روی سرور خودت می‌ماند.",
  "Notifications need sign-in, permission and an active server.":
    "اعلان به ورود، اجازه مرورگر و سرور روشن نیاز دارد.",
  "Install from your browser menu.":
    "در منوی مرورگر، نصب برنامه یا افزودن به صفحه اصلی را انتخاب کن.",
  "Payments and repayments are tracked separately.":
    "برای اثر روی موجودی حساب، تراکنش پرداخت یا بازپرداخت را هم ثبت کن.",
  "Released assets are removed from this list.":
    "دارایی از این فهرست حذف می‌شود؛ مبلغ آزادشده را جدا به حساب اضافه کن.",
  "Monthly schedules adjust for shorter months.":
    "سررسید ماه‌های کوتاه‌تر به آخر ماه منتقل می‌شود.",
  "Market data may be delayed.": "نرخ‌ها ممکن است با تأخیر باشند.",
  "Daily charts fill as real quotes arrive.":
    "نمودار روزانه با دریافت نرخ‌های واقعی کامل می‌شود.",
  "Source may have gaps on holidays.":
    "تاریخچه ممکن است در تعطیلی بازار فاصله داشته باشد.",
  "Saved.": "ذخیره شد.",
  "Deleted.": "حذف شد.",
  "Paid status updated.": "وضعیت پرداخت تغییر کرد.",
  "Create an account first.": "ابتدا یک حساب بساز.",
  "Delete this record?": "این مورد حذف شود؟",
  "Deletion syncs to your other devices.":
    "بعد از همگام‌سازی از دستگاه‌های دیگر هم حذف می‌شود.",
  "This account has transactions.":
    "این حساب تراکنش دارد. ابتدا آن‌ها را حذف یا منتقل کن.",
  "Release this asset?": "این دارایی آزاد شده؟",
  "Google sign-in is not configured.": "ورود گوگل هنوز فعال نیست.",
  "Set up Google credentials on your server. Local use is available.":
    "کلیدهای گوگل را روی سرور تنظیم کن. فعلاً حالت محلی فعال است.",
  "Sign in for background reminders.":
    "برای یادآوری در پس‌زمینه با گوگل وارد شو.",
  "Push is not supported here.": "این مرورگر اعلان را پشتیبانی نمی‌کند.",
  "Notifications are off.": "اعلان خاموش است.",
  "Reminders enabled.": "یادآوری فعال شد.",
  "Could not enable reminders.": "یادآوری فعال نشد.",
  "No guest records.": "اطلاعات مهمانی نیست.",
  "Import local records?": "اطلاعات محلی منتقل شود؟",
  "Existing imports will not be duplicated.":
    "موارد قبلی دوباره منتقل نمی‌شوند.",
  Import: "انتقال",
  "Queued for sync.": "در صف همگام‌سازی قرار گرفت.",
  "Sign out?": "از حساب خارج می‌شوی؟",
  "Sync pending changes first.": "ابتدا تغییرات ارسال‌نشده را همگام کن.",
  "The local copy will be cleared.": "نسخه محلی این حساب پاک می‌شود.",
  "Sign out and clear": "خروج و پاک‌کردن نسخه محلی",
  "Sync failed. Changes are kept locally.":
    "همگام‌سازی انجام نشد؛ تغییرات روی دستگاه محفوظ‌اند.",
  "Server unavailable.": "سرور در دسترس نیست.",
  "Choose a version": "نسخه را انتخاب کن",
  "This record changed on another device.":
    "این مورد در دستگاه دیگری تغییر کرده.",
  "This device": "این دستگاه",
  "Server version": "نسخه سرور",
  "Keep server": "نسخه سرور",
  "Keep mine": "تغییر من",
  Deleted: "حذف‌شده",
  "Unsynced changes": "تغییرات ارسال‌نشده",
  "Export before discarding.": "قبل از حذف، از تغییرات خروجی بگیر.",
  "Discard unsynced changes": "حذف تغییرات ارسال‌نشده",
  "This reloads the server version.": "نسخه سرور دوباره دریافت می‌شود.",
  "Sign-in failed.": "ورود انجام نشد.",
  "Try signing in again.": "دوباره برای ورود تلاش کن.",
  "Browser storage unavailable.": "ذخیره‌سازی مرورگر در دسترس نیست.",
  "Allow local storage and reopen the app.":
    "ذخیره‌سازی مرورگر را فعال و برنامه را دوباره باز کن.",
  "Something went wrong.": "عملیات انجام نشد.",
  "Complete this field.": "این قسمت را کامل کن.",
  "Check this value.": "مقدار را بررسی کن.",
  "Enter a valid amount.": "مبلغ را درست وارد کن.",
  "Enter a name and valid balance.": "نام و موجودی اولیه را درست وارد کن.",
  "Choose different accounts.": "حساب مبدأ و مقصد متفاوت باشند.",
  "Choose a date.": "تاریخ را انتخاب کن.",
  "This budget already exists.": "بودجه این دسته قبلاً تعریف شده است.",
  "Enter a goal, target and savings.":
    "نام هدف، مبلغ و پس‌انداز را درست وارد کن.",
  "Enter an installment title and valid reminder days.":
    "عنوان قسط و روزهای یادآوری را درست وارد کن.",
  "Returned amount cannot exceed the loan.":
    "بازپرداخت از مبلغ قرض بیشتر نباشد.",
  "Choose 1 to 100 installments.": "تعداد اقساط بین ۱ تا ۱۰۰ باشد.",
  "Date must be before 2101.": "تاریخ باید قبل از سال ۲۱۰۱ باشد.",
  "This record changed. Reopen the form.":
    "این مورد تغییر کرده؛ فرم را دوباره باز کن.",
  "Another device changed this record.": "این مورد در دستگاه دیگری تغییر کرده.",
  "The selected account does not exist.": "حساب انتخاب‌شده وجود ندارد.",
  "This category already has a budget for this month.":
    "بودجه این دسته در این ماه وجود دارد.",
  "Your session expired. Refresh the page.": "نشست منقضی شده؛ صفحه را تازه کن.",
  "Amount must be a positive whole-toman value, up to 1 trillion.":
    "مبلغ باید عدد صحیح مثبت و حداکثر هزار میلیارد تومان باشد.",
};
Object.assign(fa, {
  "Connected portfolio": "تجمیع",
  "Download extension": "دانلود افزونه",
  "Receive from extension": "دریافت از افزونه",
  "Import JSON": "ورود JSON",
  "On this device": "فقط این دستگاه",
  "Cloud synced": "همگام با سرور",
  Conflict: "تداخل تغییرات",
  "Connect the extension": "اتصال افزونه",
  "Install the extension in desktop Chrome or Edge. Open your provider portfolio or installment page and capture it. Review the columns and save. In the extension, connect this app URL, then return here to receive the captures.":
    "افزونه را در Chrome یا Edge کامپیوتر نصب کن. صفحه پرتفو یا اقساط هر سرویس را باز کن، روی افزونه بزن و پس از بررسی ستون‌ها ذخیره کن. نشانی این برنامه را در افزونه ثبت و اتصال را تأیید کن؛ سپس به این صفحه برگرد.",
  "Mobile Chrome does not run this extension. Sync here, then open the same app account on your phone.":
    "افزونه در Chrome موبایل اجرا نمی‌شود؛ اینجا همگام کن و روی گوشی وارد همین حساب برنامه شو.",
  "Live provider accounts have not been verified. Table mapping and manual CSV are available; missing data stays unknown.":
    "خواندن حساب واقعی سرویس‌ها هنوز تأیید نشده. انتخاب ستون‌ها و ورود CSV در دسترس است؛ داده غایب، نامشخص می‌ماند.",
  "Cloud sync": "همگام‌سازی بین دستگاه‌ها",
  "On this hosted app, portfolio snapshots sync through your ChatGPT sign-in. On your own .NET server, they sync through Google. Source passwords and cookies are never collected.":
    "در این نسخه، اطلاعات تجمیع با حساب ChatGPT و روی سرور شخصی .NET با حساب گوگل همگام می‌شود. رمز و کوکی سرویس‌ها دریافت نمی‌شوند.",
  "Currently local. Sign in to your deployed app to sync across devices.":
    "فعلاً اطلاعات محلی است؛ برای دیدن روی دستگاه‌های دیگر باید وارد حساب برنامه شوی.",
  "Paste a table / CSV": "ورود جدول کپی‌شده / CSV",
  "Reload cloud data": "دریافت نسخه سرور",
  "Reload cloud data?": "نسخه سرور دریافت شود؟",
  "Export first. Unsynced portfolio edits will be discarded.":
    "اول خروجی بگیر؛ تغییرات ارسال‌نشده تجمیع کنار گذاشته می‌شوند.",
  "Remove imported source?": "نسخه واردشده حذف شود؟",
  "Only the imported copy is removed. Your provider account stays unchanged.":
    "فقط نسخه واردشده از این فهرست حذف می‌شود؛ حساب اصلی سرویس تغییری نمی‌کند.",
  "Exit demo to import your data.":
    "برای ورود اطلاعات خودت از حالت نمونه خارج شو.",
  "Portfolio file is too large.": "فایل تجمیع بیش از حد بزرگ است.",
  "Import failed.": "ورود اطلاعات انجام نشد.",
  "Import portfolio?": "اطلاعات تجمیع وارد شود؟",
  Rows: "ردیف",
  "Complete list replaces missing rows in the same source.":
    "فهرست کامل: ردیف‌های غایب همین منبع جایگزین می‌شوند.",
  "Partial list keeps previous rows.": "فهرست ناقص: ردیف‌های قبلی حفظ می‌شوند.",
  "Reviewed snapshots will sync to your app account when signed in.":
    "پس از تأیید و در صورت ورود به حساب، این اطلاعات روی سرور برنامه هم ذخیره می‌شود.",
  "Connect the extension to this app URL, then reload this page.":
    "نشانی همین برنامه را در افزونه ثبت و اتصال را تأیید کن؛ سپس این صفحه را تازه کن.",
  "Extension connection failed.": "اتصال افزونه انجام نشد.",
  "Cloud conflict. Export local data before reloading cloud data.":
    "نسخه سرور با تغییرات محلی تداخل دارد؛ قبل از دریافت نسخه سرور، خروجی بگیر.",
  "Sign in again to sync.": "برای همگام‌سازی دوباره وارد حساب شو.",
  "Portfolio sync failed. Your data is kept locally.":
    "همگام‌سازی تجمیع انجام نشد؛ اطلاعات روی این دستگاه محفوظ است.",
  "Invalid portfolio file.": "ساختار فایل تجمیع معتبر نیست.",
  "An older capture cannot replace newer data.":
    "اطلاعات قدیمی نمی‌تواند جایگزین اطلاعات جدیدتر شود.",
  "Invalid decimal.": "مقدار عددی معتبر نیست.",
  "Duplicate row key. Choose a unique reference column.":
    "شناسه ردیف تکراری است؛ ستون شناسه یکتا را انتخاب کن.",
});
Object.assign(fa, {
  "Import captures": "واردکردن اطلاعات",
  Portfolio: "تجمیع",
});
Object.assign(fa, {
  "Monthly plan": "برنامه ماهانه",
  "Monthly expenses": "هزینه‌های ثابت",
  Notes: "یادداشت‌ها",
  "New note": "یادداشت جدید",
  Note: "یادداشت",
  Content: "متن",
  Pinned: "سنجاق‌شده",
  Pin: "سنجاق کن",
  Unpin: "بردار",
  "Pin note": "سنجاق‌کردن یادداشت",
  "Search notes": "جست‌وجوی یادداشت",
  "No notes yet.": "هنوز یادداشتی نیست.",
  "New category": "دسته جدید",
  "Category name": "نام دسته",
  "Your categories": "دسته‌های من",
  Color: "رنگ",
  "Deleted category": "دسته حذف‌شده",
  "Create plan": "ساخت برنامه",
  "Edit plan": "ویرایش برنامه",
  "Plan month": "ماه برنامه",
  "Monthly money": "پول این ماه",
  "Monthly money (toman)": "پول این ماه (تومان)",
  "Actually allocated": "تخصیص واقعی",
  Remaining: "باقی‌مانده",
  "Planned allocation": "تقسیم برنامه‌ریزی‌شده",
  "Actual allocation": "تقسیم واقعی",
  Unassigned: "تقسیم‌نشده",
  Planned: "برنامه",
  Actual: "واقعی",
  "Left / over": "باقی / اضافه‌خرج",
  Percent: "درصد",
  "Add category": "افزودن دسته",
  "Remove category": "حذف دسته",
  "Check percentages.": "درصدها را بررسی کن.",
  Year: "سال",
  Day: "روز",
  "Solar Hijri calendar": "تقویم شمسی",
  "Choose a complete Persian date.": "روز، ماه و سال شمسی را کامل انتخاب کن.",
  "Invalid Persian date.": "تاریخ شمسی معتبر نیست.",
  "Invalid Persian year.": "سال شمسی معتبر نیست.",
  "Invalid Persian month.": "ماه شمسی معتبر نیست.",
  "Saving converts this budget to the selected Persian month.":
    "با ذخیره، این بودجه به ماه شمسی انتخاب‌شده منتقل می‌شود.",
  "Give every part of your monthly money a purpose.":
    "برای هر بخش پول این ماه، یک مقصد مشخص کن.",
  "Plan your month": "این ماه را بچین",
  "Enter your monthly amount, add your own categories and set their percentages.":
    "مبلغ ماهانه، دسته‌ها و درصد هر کدام را مشخص کن.",
  "Where it actually went": "در عمل کجا رفت؟",
  "No actual spending in this month yet.": "این ماه هنوز هزینه‌ای ثبت نشده.",
  "Actual allocation counts expenses and explicitly categorized transfers once. Unmarked transfers and tracking goals are excluded.":
    "هزینه‌ها و انتقال‌های دارای دسته، یک‌بار شمرده می‌شوند؛ انتقال بدون دسته و هدف‌های پس‌انداز در این جمع نیستند.",
  "Up to 100%. The rest stays unassigned.":
    "حداکثر ۱۰۰٪؛ بقیه پول تقسیم‌نشده می‌ماند.",
  "Enter a valid monthly amount and categories.":
    "مبلغ ماهانه و دسته‌ها را درست وارد کن.",
  "Each category can appear only once.": "هر دسته فقط یک‌بار در برنامه باشد.",
  "Percentages must total 100% or less.": "جمع درصدها نباید از ۱۰۰٪ بیشتر شود.",
  "Use up to 2 decimal places for percentages.":
    "درصد را با حداکثر دو رقم اعشار وارد کن.",
  "Use at most 30 categories.": "حداکثر ۳۰ دسته انتخاب کن.",
  "This month already has a plan.": "این ماه قبلاً برنامه دارد.",
  "This category name already exists.": "این نام دسته قبلاً وجود دارد.",
  "Move records using this category before deleting it.":
    "قبل از حذف، مواردی که از این دسته استفاده می‌کنند را جابه‌جا کن.",
  Investment: "سرمایه‌گذاری",
  Savings: "پس‌انداز",
  "Enter a valid title or name.": "نام یا عنوان را درست وارد کن.",
  "Enter a title and a note up to 4000 characters.":
    "عنوان و متن حداکثر ۴۰۰۰ کاراکتری وارد کن.",
  "New monthly expense": "هزینه ثابت جدید",
  "Monthly expense": "هزینه ثابت",
  "Expected this month": "تعهد این ماه",
  "Recorded payments": "پرداخت ثبت‌شده",
  "Still to pay": "مانده پرداخت",
  "Day of Persian month": "روز ماه شمسی",
  "Starts in": "از ماه",
  "Ends in": "تا ماه",
  "Has an end month": "ماه پایان دارد",
  "Default account": "حساب پیش‌فرض",
  "Choose when recording payment": "هنگام ثبت پرداخت انتخاب می‌کنم",
  "View payment": "دیدن پرداخت",
  "Record payment": "ثبت پرداخت",
  "No monthly expenses for this month.": "برای این ماه هزینه ثابتی ثبت نشده.",
  "Invalid recurring expense schedule.":
    "مبلغ، روز و بازه هزینه ثابت را بررسی کن.",
  "This monthly expense is already recorded.":
    "پرداخت این هزینه برای این ماه قبلاً ثبت شده.",
  "Record payment creates one expense in your account and updates the monthly plan. It does not pay the provider.":
    "ثبت پرداخت یک هزینه در حساب ایجاد می‌کند و نتیجه برنامه ماهانه را به‌روز می‌کند؛ پرداخت بانکی انجام نمی‌دهد.",
  "Investment insights": "پیشنهادها",
  "The price column unit must match the selected source unit.":
    "واحد ستون قیمت باید با واحد انتخاب‌شده یکسان باشد.",
  "New investment step": "پله سرمایه‌گذاری جدید",
  "Investment step": "پله سرمایه‌گذاری",
  "Investment steps": "پله سرمایه‌گذاری",
  "Investment title": "عنوان سرمایه‌گذاری",
  "Invested amount (toman)": "مبلغ سرمایه‌گذاری (تومان)",
  "Investment date": "تاریخ سرمایه‌گذاری",
  "Current value (optional)": "ارزش فعلی (اختیاری)",
  "Valuation date (if value entered)": "تاریخ ارزش‌گذاری (اگر مبلغ وارد شد)",
  "Investment steps are tracking records. Record the account movement separately.":
    "پله‌ها برای مقایسه‌اند؛ گردش حساب را جدا ثبت کن.",
  "Your investment steps, compared with the same money and dates.":
    "همان پول، همان تاریخ‌ها؛ نتیجه در بازارهای دیگر.",
  "A look back, not a forecast": "نگاه به گذشته؛ نه پیش‌بینی",
  "The best historical mix uses information known today. It is not a recommendation for future returns.":
    "سبد برتر گذشته با اطلاعات امروز محاسبه می‌شود؛ بازده آینده را پیشنهاد یا تضمین نمی‌کند.",
  "Total contributed": "جمع سرمایه واردشده",
  "Actual value": "ارزش واقعی",
  "Enter actual values with matching valuation dates.":
    "ارزش واقعی پله‌ها را با تاریخ ارزش‌گذاری یکسان وارد کن.",
  "Comparison date": "تاریخ مقایسه",
  "Latest common available date": "آخرین تاریخ مشترکِ در دسترس",
  "Yaghoot Agah": "یاقوت آگاه",
  "History incomplete": "تاریخچه ناقص",
  "Covered steps": "پله‌های قابل محاسبه",
  "No usable price": "قیمت موجود نیست",
  "Each investment step": "نتیجه هر پله",
  "Buy date": "تاریخ خرید فرضی",
  "Add your first investment step": "اولین پله را ثبت کن",
  "Enter the amount and Persian date of each contribution.":
    "مبلغ و تاریخ شمسی هر پله را وارد کن.",
  "Best historical mix under your limits": "سبد برتر گذشته با محدودیت‌های تو",
  "Hindsight only": "فقط نتیجه گذشته",
  "Maximum per asset (%)": "سقف هر دارایی (٪)",
  "Minimum fixed income (%)": "حداقل درآمد ثابت (٪)",
  "Historical allocation": "ترکیب تاریخی",
  "All four benchmarks need full price coverage before a historical mix can be calculated.":
    "برای محاسبه سبد، تاریخچه کامل هر چهار بازار لازم است.",
  "Without allocation limits, the historical maximum is 100% in the best available benchmark":
    "بدون سقف تخصیص، بیشترین بازده گذشته با ۱۰۰٪ سرمایه در بهترین بازارِ قابل محاسبه حاصل می‌شود",
  "Calculation method": "روش محاسبه",
  "Each contribution buys at the first available daily close on or after its date, within 7 days. All assets are valued on the common comparison date, using a price no more than 7 days old. Missing data is not interpolated.":
    "خرید هر پله با اولین قیمت پایانی در تاریخ آن یا حداکثر ۷ روز بعد فرض می‌شود. ارزش‌گذاری همه بازارها در تاریخ مشترک و با قیمت حداکثر ۷ روز قبل انجام می‌شود. قیمت غایب تخمین زده نمی‌شود.",
  "Bitcoin is converted from USD to toman using the historical dollar rate. The mix keeps the same weights for every contribution, without rebalancing, fees, spreads or taxes, and permits fractional units.":
    "بیت‌کوین با نرخ دلار همان دوره به تومان تبدیل می‌شود. وزن سبد در تمام پله‌ها ثابت است؛ بازتوازن، کارمزد، اختلاف خرید و فروش و مالیات لحاظ نمی‌شوند و خرید واحد کسری فرض می‌شود.",
  "Fund comparison uses Yaghoot Agah unit prices, not an assumed annual yield. If a split needs adjustment or data is unavailable, import adjusted history.":
    "مقایسه یاقوت با قیمت واحد صندوق است، نه نرخ سالانه فرضی. اگر تاریخچه نیازمند تعدیل یا ناموجود باشد، داده تعدیل‌شده وارد کن.",
  "Price history and sources": "تاریخچه قیمت و منابع",
  "Bitcoin · USD source": "بیت‌کوین · منبع دلاری",
  "Daily prices": "قیمت روزانه",
  "Not loaded": "دریافت نشده",
  "Provider history unavailable": "تاریخچه منبع در دسترس نیست",
  "Import historical unit prices in rial or toman. All saved comparison prices are in toman. Manual values are labelled with your source.":
    "قیمت تاریخی هر واحد را با ریال یا تومان وارد کن؛ خروجی محاسبه تومانی است. داده دستی با نام منبع تو مشخص می‌شود.",
  Benchmark: "بازار مقایسه",
  "Source unit": "واحد منبع",
  Rial: "ریال",
  "Source name": "نام منبع",
  "User import": "ورود دستی",
  "These are comparable unit prices, adjusted for splits where needed.":
    "این‌ها قیمت واحدِ قابل مقایسه و در صورت نیاز تعدیل‌شده‌اند.",
  "Import price history": "ورود تاریخچه قیمت",
  "Import up to 5000 rows. Existing dates are updated; other dates are kept.":
    "حداکثر ۵۰۰۰ ردیف؛ تاریخ‌های مشترک به‌روز و بقیه حفظ می‌شوند.",
  "The latest common price is outdated. Import recent history before comparing with today.":
    "آخرین قیمت مشترک قدیمی است؛ برای مقایسه با امروز، تاریخچه جدید وارد کن.",
  "Price history is unavailable. You can import CSV.":
    "تاریخچه قیمت در دسترس نیست؛ می‌توانی CSV وارد کنی.",
  "Choose a valuation date on or after the investment.":
    "تاریخ ارزش‌گذاری باید برابر یا بعد از تاریخ سرمایه‌گذاری باشد.",
  "Enter an investment title, amount and date.":
    "عنوان، مبلغ و تاریخ سرمایه‌گذاری را وارد کن.",
  "Use a cap of 25–100% and a fund minimum no larger than the cap.":
    "سقف هر دارایی باید ۲۵ تا ۱۰۰٪ و حداقل صندوق، حداکثر برابر همان سقف باشد.",
  "These allocation limits cannot total 100%.":
    "با این محدودیت‌ها نمی‌توان ۱۰۰٪ سرمایه را تقسیم کرد.",
  "Confirm that these are comparable adjusted unit prices.":
    "قابل مقایسه و تعدیل‌شده‌بودن قیمت‌ها را تأیید کن.",
  "Choose a benchmark and source name.": "بازار و نام منبع را مشخص کن.",
  "CSV needs date and price columns.": "CSV باید ستون date و price داشته باشد.",
  "Prices must be positive with unique dates.":
    "قیمت‌ها باید مثبت و تاریخ‌ها یکتا باشند.",
  "Import price history?": "تاریخچه قیمت وارد شود؟",
  "My money priorities": "اولویت‌های پولم",
  "Keep the emergency fund ready. Review the monthly plan before the next investment.":
    "ذخیره اضطراری را آماده نگه دار. قبل از سرمایه‌گذاری بعدی برنامه ماهانه را مرور کن.",
  "Home rent": "اجاره خانه",
  "Internet subscription": "اشتراک اینترنت",
  "First investment": "پله اول",
  "Second investment": "پله دوم",
});
Object.assign(fa, {
  "Dashboard layout": "چیدمان داشبورد",
  "Notification settings": "تنظیمات اعلان‌ها",
  "Personal reminders": "یادآورهای شخصی",
  "Dated tasks": "کارهای تاریخ‌دار",
  "Financial checks": "بررسی‌های مالی",
  "Choose notifications for this device. Disabled types also stay out of the bell count.": "نوع اعلان‌های این دستگاه را انتخاب کن؛ موارد خاموش در فهرست و عدد زنگوله هم نمی‌آیند.",
  "Review": "بررسی",
  "Financial summary": "خلاصهٔ مالی",
  "Live prices": "قیمت‌های روز",
  "This week": "این هفته",
  "Pinned items": "سنجاق‌شده‌ها",
  "Your dashboard, your way": "داشبورد به سبک تو",
  "Show what matters": "بخش‌های دلخواهت",
  "Dashboard sections": "بخش‌های داشبورد",
  "Move {section} up": "{section} بالاتر",
  "Move {section} down": "{section} پایین‌تر",
  "Move up": "بالاتر",
  "Move down": "پایین‌تر",
  "Show {section}": "نمایش {section}",
  "Dashboard preview": "پیش‌نمایش چیدمان",
  "Choose your first section": "اولین بخش را انتخاب کن",
  "Open dashboard": "دیدن داشبورد",
  "Restore default layout": "چیدمان پیش‌فرض",
  "Unsaved layout": "تغییرات ذخیره نشده",
  "Layout saved": "چیدمان ذخیره شده",
  "Save layout": "ذخیرهٔ چیدمان",
  "A little room for your priorities": "داشبوردت را بچین",
  "Choose the sections you want to see here.": "بخش‌های دلخواهت را برای نمایش انتخاب کن."
});
export function t(key, values = {}) {
  let result = isRtl() ? (fa[key] ?? key) : key;
  for (const [name, value] of Object.entries(values))
    result = result.replaceAll(`{${name}}`, String(value));
  return result;
}
export function message(text) {
  return isRtl() ? (fa[text] ?? fa["Something went wrong."]) : text;
}
export const percentage = (value) =>
  new Intl.NumberFormat(locale(), {
    style: "percent",
    maximumFractionDigits: 0,
  }).format(value / 100);
export const localizedNumber = (value, decimals = 0) =>
  new Intl.NumberFormat(locale(), { maximumFractionDigits: decimals }).format(
    value || 0,
  );
export function dueText(days) {
  if (days === 0) return t("Due today");
  const number = localizedNumber(Math.abs(days));
  return isRtl()
    ? `${number} روز ${days < 0 ? "عقب‌افتاده" : "تا سررسید"}`
    : days < 0
      ? `${number} days overdue`
      : `In ${number} days`;
}
export function countText(count, noun) {
  const singular = {
    Accounts: "Account",
    Installments: "Installment",
    Transactions: "Transaction",
  };
  return `${localizedNumber(count)} ${t(isRtl() ? singular[noun] || noun : noun)}`;
}

Object.assign(fa, {
  Planner: "برنامه‌ریز",
  "Notes, tasks, reminders and goals. Together.":
    "یادداشت، کارها، یادآورها و هدف‌ها؛ کنار هم.",
  Tasks: "کارها",
  "Open tasks": "کارهای باز",
  Checklist: "چک‌لیست",
  Task: "کار",
  "Add task": "افزودن کار",
  "Remove task": "حذف کار",
  Completed: "انجام‌شده",
  "Pin to dashboard": "سنجاق به داشبورد",
  "Pinned to your dashboard": "سنجاق‌شده‌های من",
  "New reminder": "یادآور جدید",
  "No personal reminders yet.": "هنوز یادآوری ثبت نشده.",
  "Start date": "تاریخ شروع",
  "Times (Tehran)": "ساعت‌ها (تهران)",
  Repeat: "تکرار",
  "Every (interval)": "هر چند بار",
  Once: "یک‌بار",
  "Every Persian month": "هر ماه شمسی",
  "Number of occurrences (optional)": "تعداد نوبت‌ها (اختیاری)",
  "End date (optional)": "تاریخ پایان (اختیاری)",
  Every: "هر",
  "day(s)": "روز",
  "week(s)": "هفته",
  "Persian month(s)": "ماه شمسی",
  occurrences: "نوبت",
  Next: "بعدی",
  Complete: "انجام شد",
  Reactivate: "فعال‌سازی دوباره",
  "No upcoming occurrence in the next year.": "در یک سال آینده نوبتی ندارد.",
  "Add checklist tasks inside any note.": "داخل هر یادداشت یک چک‌لیست بساز.",
  Notifications: "اعلان‌ها",
  "Mark all read": "همه را خواندم",
  "Mark read": "خواندم",
  "You are all caught up.": "اعلان تازه‌ای نداری.",
  "Reminder times use Tehran time. Push reminders need your .NET server and notification permission.":
    "ساعت‌ها بر پایه تهران‌اند. اعلان خارج از برنامه به سرور دات‌نت و اجازه اعلان نیاز دارد.",
  "Add up to 12 times, separated by commas. Monthly repeats use the Persian calendar.":
    "تا ۱۲ ساعت، جداشده با کاما. تکرار ماهانه بر پایه تقویم شمسی است.",
  "Use up to 50 unique tasks, with text up to 200 characters.":
    "تا ۵۰ کار با شناسه یکتا و متن حداکثر ۲۰۰ حرف وارد کن.",
  "Enter a valid reminder date, times and repeat schedule.":
    "تاریخ، ساعت‌ها و برنامه تکرار یادآور را درست وارد کن.",
  "Enter times as HH:mm, separated by commas.":
    "ساعت‌ها را به شکل 09:00 و با کاما جدا کن.",
  "Choose 1 to 12 unique reminder times.":
    "بین ۱ تا ۱۲ ساعت بدون تکرار انتخاب کن.",
  Money: "پول من",
  "Plan & remember": "برنامه و یادآوری",
  Investing: "سرمایه‌گذاری",
  Obligations: "تعهدات",
  Crypto: "رمزارزها",
  Metals: "فلزات",
  Currencies: "ارزها",
  Funds: "صندوق‌ها",
  Stocks: "سهام",
  "Market categories": "گروه‌های بازار",
  "Search market": "جست‌وجوی بازار",
  "Search symbols, funds or currencies": "جست‌وجوی نماد، صندوق یا ارز",
  "Quoted instruments": "نماد دارای قیمت",
  "No matching instruments.": "نمادی پیدا نشد.",
  "Redemption NAV": "NAV ابطال",
  "Closing price": "قیمت پایانی",
  "Spot price": "قیمت نقدی",
  "NAV unavailable": "NAV ناموجود",
  "Last known": "آخرین داده",
  "Each instrument shows its own source, unit and update time. Unavailable prices are never estimated.":
    "منبع، واحد و زمان هر نماد جداست. قیمت ناموجود تخمین زده نمی‌شود.",
  Ethereum: "اتریوم",
  Copper: "مس",
  "Gram / Toncoin": "گرام / تون‌کوین",
  Euro: "یورو",
  "toman / mithqal": "تومان / مثقال",
  "USD / tonne": "دلار / تن",
  "toman / unit": "تومان / واحد",
  "toman / share": "تومان / سهم",
  "Weekly money check": "مرور هفتگی پول",
  "Review the plan and upcoming installments.":
    "برنامه ماه و قسط‌های پیش‌رو را مرور کن.",
  "Review monthly spending": "مرور هزینه‌های ماه",
  "Set aside emergency savings": "کنار گذاشتن ذخیره اضطراری",
  "toman / EUR": "تومان / EUR",
  "toman / GBP": "تومان / GBP",
  "toman / AED": "تومان / AED",
  "toman / TRY": "تومان / TRY",
  "toman / CHF": "تومان / CHF",
  "toman / CNY": "تومان / CNY",
  "toman / TON": "تومان / TON",
  "toman / USDT": "تومان / USDT",
  "USD / ETH": "دلار / ETH",
  "USD / TRX": "دلار / TRX",
  "USD / SOL": "دلار / SOL",
  "USD / BNB": "دلار / BNB",
  "USD / XRP": "دلار / XRP",
  "USD / DOGE": "دلار / DOGE",
  "USD / ADA": "دلار / ADA",
  "USD / LTC": "دلار / LTC",
  "USD / DOT": "دلار / DOT",
});

Object.assign(fa, { All: "همه", Reminder: "یادآور" });

Object.assign(fa, {
  "Canvas notebook": "دفتر طراحی",
  "Handwritten notes": "دست‌نوشته‌ها",
  "New canvas": "دست‌نوشته جدید",
  "Open canvas": "باز کردن صفحه طراحی",
  "Untitled canvas": "دست‌نوشته بی‌نام",
  "Canvas title": "عنوان دست‌نوشته",
  "Drawing tools": "ابزارهای طراحی",
  "Drawing canvas": "صفحه طراحی",
  Pen: "قلم",
  Highlighter: "هایلایتر",
  Eraser: "پاک‌کن",
  "Select / move": "انتخاب و جابه‌جایی",
  Pan: "حرکت صفحه",
  Line: "خط",
  Arrow: "پیکان",
  Rectangle: "مستطیل",
  Ellipse: "بیضی",
  Text: "متن",
  Stroke: "ضخامت",
  Undo: "برگردان",
  Redo: "انجام دوباره",
  "Zoom out": "کوچک‌نمایی",
  "Zoom in": "بزرگ‌نمایی",
  "Delete selected": "حذف انتخاب‌شده",
  "Text for the text tool": "متن را بنویس، سپس روی صفحه بزن",
  "Stylus only": "فقط قلم دستگاه",
  "Export SVG": "خروجی SVG",
  "Save & close": "ذخیره و بستن",
  "Recovered drawing draft.": "پیش‌نویس دست‌نوشته بازیابی شد.",
  "Pen, mouse or touch. Your drawing stays in this note.":
    "با قلم، ماوس یا لمس بنویس؛ طراحی در همین یادداشت می‌ماند.",
  "Draft saved on this device.": "پیش‌نویس روی این دستگاه ذخیره شد.",
  "Undo keeps your last 30 edits. Drafts stay on this device until you save.":
    "۳۰ تغییر آخر قابل برگشت است؛ پیش‌نویس تا زدن ذخیره روی همین دستگاه می‌ماند.",
  "OPEN CANVAS": "صفحه آزاد",
  "Enter text first, then tap the paper.":
    "اول متن را بنویس، سپس روی صفحه بزن.",
  "YOUR PORTFOLIO": "دارایی‌های من",
  "Asset performance": "سود و زیان دارایی‌ها",
  "Unrealized gains on the open purchases you record.":
    "سود و زیان دارایی‌هایی که هنوز نگه داشته‌ای.",
  "New asset": "دارایی جدید",
  "Tracked value": "ارزش دارایی‌ها",
  "valued assets": "دارایی ارزش‌گذاری‌شده",
  "Unrealized profit / loss": "سود / زیان",
  "assets with known cost": "دارایی با بهای خرید مشخص",
  "Purchase cost": "بهای خرید",
  "Fees belong in the total purchase cost.":
    "کارمزد را در بهای کل خرید حساب کن.",
  "Valued on": "زمان ارزش‌گذاری",
  "Manual valuation": "ارزش‌گذاری دستی",
  "Purchases & valuation": "خریدها و ارزش‌گذاری",
  Value: "ارزش",
  units: "واحد",
  "Personal asset": "دارایی شخصی",
  "Undated capture": "زمان ارزش‌گذاری نامشخص",
  "Edit purchases": "ویرایش خریدها",
  "Set purchase cost": "ثبت بهای خرید",
  "Add your purchase cost": "بهای خرید را ثبت کن",
  "Quantity changed. Update open purchases.":
    "مقدار دارایی عوض شده؛ خریدهای باز را اصلاح کن.",
  "Add a valuation or link a market symbol.":
    "نوع دارایی یا ارزش‌گذاری را مشخص کن.",
  "Source unavailable. Sync the captured asset again.":
    "منبع موجود نیست؛ دارایی را دوباره همگام کن.",
  "Valuation date not supplied by the source.":
    "منبع، تاریخ ارزش‌گذاری نداده است.",
  "Add an asset or receive your holdings from the extension.":
    "دارایی بساز یا اطلاعات آن را از افزونه دریافت کن.",
  "Only open holdings are compared. Sold positions and dividends are not included. Charts use available unadjusted market prices or your dated valuations.":
    "محاسبه برای دارایی‌های نگهداری‌شده است؛ فروش و سود نقدی در آن نیست. نمودار از قیمت خام بازار یا ارزش‌گذاری تاریخ‌دار تو استفاده می‌کند.",
  "History is still accumulating.": "تاریخچه در حال کامل‌شدن است.",
  "Add dated valuations or wait for more market observations. Missing prices are not estimated.":
    "ارزش‌گذاری تاریخ‌دار اضافه کن یا منتظر داده بازار بمان؛ قیمت ناموجود تخمین زده نمی‌شود.",
  "Unrealized profit / loss chart": "نمودار سود و زیان",
  Zero: "صفر",
  Quantity: "مقدار دارایی",
  "Total purchase cost (toman)": "بهای کل خرید (تومان)",
  "Purchase date": "تاریخ خرید",
  "Remove purchase": "حذف خرید",
  "Asset name": "نام دارایی",
  "Asset type / market price": "نوع دارایی / قیمت بازار",
  "Captured / manual value": "ارزش دریافت‌شده / دستی",
  "Open purchases": "خریدهای باز",
  "Add purchase": "افزودن خرید",
  "Record only the purchases you still hold. Include fees in cost. Quantities must match captured holdings.":
    "خریدهایی را ثبت کن که هنوز نگه داشته‌ای؛ با کارمزد. مقدار باید با دارایی دریافت‌شده برابر باشد.",
  "Dated manual valuations": "ارزش‌گذاری‌های تاریخ‌دار",
  "One line per date: 1405/08/25, 12000000. Amount is the total asset value in toman.":
    "هر سطر: تاریخ شمسی، ارزش کل به تومان؛ مثال 1405/08/25, 12,000,000",
  "Unit price": "قیمت هر واحد",
  "Estimated asset value": "ارزش دارایی با نرخ بازار",
  "Choose an asset type to fetch its market price, or enter a manual valuation.":
    "نوع دارایی را برای دریافت قیمت انتخاب کن؛ یا ارزش‌گذاری دستی وارد کن.",
  "Google sign-in setup": "راه‌اندازی ورود گوگل",
  "Ready to sign in": "آماده ورود",
  "OAuth keys required": "کلیدهای OAuth لازم است",
  "Google only identifies you. Your notes, drawings and financial records sync to this app server; Gmail messages are not accessed.":
    "گوگل فقط هویت تو را مشخص می‌کند. یادداشت‌ها، دست‌نوشته‌ها و اطلاعات مالی با سرور برنامه همگام می‌شوند؛ ایمیل‌ها خوانده نمی‌شوند.",
  "Create a Web application OAuth client in Google Cloud, add your account as a test user, then register this exact redirect URI:":
    "در Google Cloud یک OAuth Client از نوع Web application بساز، حسابت را به Test users اضافه کن و این آدرس بازگشت را دقیق ثبت کن:",
  "Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET as server secrets.":
    "GOOGLE_CLIENT_ID و GOOGLE_CLIENT_SECRET را در تنظیمات امن سرور ثبت کن.",
  "Set Authentication:Google:ClientId and Authentication:Google:ClientSecret on the .NET server. Use scripts/setup-google.ps1 for local setup.":
    "در سرور دات‌نت Authentication:Google:ClientId و Authentication:Google:ClientSecret را تنظیم کن؛ برای اجرای محلی اسکریپت scripts/setup-google.ps1 آماده است.",
  "The client secret stays on the server. No Gmail password is needed.":
    "Client Secret فقط روی سرور می‌ماند؛ رمز جیمیل لازم نیست.",
  "Google OAuth keys are not configured yet. See the Google sign-in setup section in Settings.":
    "کلیدهای OAuth گوگل هنوز تنظیم نشده‌اند؛ بخش راه‌اندازی ورود گوگل در تنظیمات را ببین.",
  "Import previous captures": "وارد کردن دریافت‌های قبلی",
  "Google sign-in syncs your full notebook and finances. Existing ChatGPT portfolio captures can be imported after Google sign-in. Source passwords and cookies are never collected.":
    "ورود گوگل، دفتر یادداشت و اطلاعات مالی را همگام می‌کند. دریافت‌های قبلی حساب ChatGPT را پس از ورود گوگل وارد کن. رمز و کوکی سرویس‌های مالی خوانده نمی‌شوند.",
  "Invalid drawing document.": "صفحه طراحی معتبر نیست.",
  "Invalid drawing element.": "یکی از اجزای طراحی معتبر نیست.",
  "Drawing is too large or contains invalid points.":
    "طراحی بیش از حد بزرگ است یا نقطه نامعتبر دارد.",
  "Drawing note is too large.": "حجم دست‌نوشته بیش از حد مجاز است.",
  "Invalid asset position.": "اطلاعات دارایی معتبر نیست.",
  "Enter valid open purchases.":
    "خریدهای باز را با مقدار و بهای معتبر وارد کن.",
  "Enter a valid asset valuation.":
    "ارزش‌گذاری دارایی را با تاریخ و مبلغ معتبر وارد کن.",
  "Invalid asset amount or quantity.": "مبلغ یا مقدار دارایی معتبر نیست.",
  "Asset position exceeds the supported amount.":
    "مقدار دارایی بیش از حد مجاز است.",
  "My investment map": "نقشه سرمایه‌گذاری من",
  "Gold savings": "پس‌انداز طلا",
  "Dollar reserve": "ذخیره دلاری",
});

Object.assign(fa, {
  "Valuation predates the latest purchase.":
    "ارزش‌گذاری از آخرین خرید قدیمی‌تر است.",
});

Object.assign(fa, {
  Optional: "اختیاری",
  gram: "گرم",
  tonne: "تن",
  share: "سهم",
  unit: "واحد",
  mithqal: "مثقال",
});

Object.assign(fa, { "Add drawing": "افزودن طراحی" });

Object.assign(fa, { Asset: "دارایی" });

Object.assign(fa, {
  Workbench: "میز کار",
  "YOUR SPACE, YOUR WAY": "فضای تو، به سبک تو",
  "Money overview": "نمای کلی پول",
  "Add component": "افزودن کامپوننت",
  Arrange: "چیدن کارت‌ها",
  "Done arranging": "پایان چیدمان",
  cards: "کارت",
  "Desk background": "پس‌زمینهٔ میز کار",
  "Card background": "پس‌زمینهٔ کارت",
  "Card settings": "تنظیمات کارت",
  "Card title": "عنوان کارت",
  "Move card": "جابه‌جایی کارت",
  "Resize card": "تغییر اندازهٔ کارت",
  "Drag to resize": "برای تغییر اندازه بکش",
  "Arrow keys move; Shift + arrow keys resize.":
    "کلیدهای جهت: جابه‌جایی؛ با Shift: تغییر اندازه.",
  "Drag a header to move. Pull a corner to resize. Changes save automatically.":
    "عنوان کارت را برای جابه‌جایی و گوشه را برای تغییر اندازه بکش؛ تغییرها خودکار ذخیره می‌شوند.",
  "Your live components, in your own arrangement.":
    "اطلاعات به‌روز برنامه، با چیدمان تو.",
  "Swipe sideways to explore the full desk.":
    "برای دیدن تمام میز، به طرفین بکش.",
  "Scrollable workbench": "میز کار قابل پیمایش",
  "Make room for what matters.": "میزت را با چیزهای مهم بچین.",
  "Each card uses live app data. Removing a card keeps your records.":
    "کارت‌ها به داده‌های برنامه وصل‌اند؛ حذف کارت، اطلاعاتت را حذف نمی‌کند.",
  "Note to display": "یادداشت مورد نمایش",
  "Latest notes": "آخرین یادداشت‌ها",
  "Latest handwritten note": "آخرین دست‌نوشته",
  "This note is no longer available.": "این یادداشت دیگر در دسترس نیست.",
  "No handwritten notes yet.": "هنوز دست‌نوشته‌ای نداری.",
  "Includes drawing": "دارای طراحی",
  "Due this month": "سررسید این ماه",
  "Account balance": "موجودی حساب‌ها",
  "No assets yet.": "هنوز دارایی ثبت نشده.",
  "No outstanding loans.": "طلب بازی نداری.",
  "No upcoming reminders.": "یادآور پیشِ رو نداری.",
  "Nothing here yet.": "هنوز چیزی اینجا نیست.",
  "Add an account to start.": "برای شروع، حساب اضافه کن.",
  "Create a monthly plan first.": "ابتدا برنامهٔ ماهانه بساز.",
  "Theme color": "رنگ پوسته",
  "Use color": "انتخاب رنگ",
  "Custom color": "رنگ دلخواه",
  "Color picker": "انتخاب‌گر رنگ",
  "Hex color": "کد رنگ",
  "Leave empty to follow the app theme.": "برای هماهنگی با پوسته، خالی بگذار.",
  Column: "ستون",
  Row: "ردیف",
  Width: "عرض",
  Height: "ارتفاع",
  "Initial size": "اندازهٔ اولیه",
  Small: "کوچک",
  Medium: "متوسط",
  Large: "بزرگ",
  Tiny: "خیلی کوچک",
  "Remove card": "حذف کارت",
  "That space is occupied.": "این خانه‌ها اشغال شده‌اند.",
  "That space is occupied. Choose another position or size.":
    "این خانه‌ها اشغال شده‌اند؛ جای دیگر یا اندازهٔ دیگری انتخاب کن.",
  "Not enough room. Try a smaller card, or resize an existing one.":
    "فضای کافی نیست؛ کارت کوچک‌تری انتخاب کن یا اندازهٔ کارت‌های میز را تغییر بده.",
  "Invalid workbench layout.": "چیدمان میز کار معتبر نیست.",
  "Invalid workbench card.": "تنظیمات کارت معتبر نیست.",
  "Only one workbench is allowed.": "برای هر حساب یک میز کار وجود دارد.",
});

Object.assign(fa, { Open: "باز کردن" });

Object.assign(fa,{
  "Appearance": "ظاهر",
  "Store data on this device only": "ذخیره فقط روی این دستگاه",
  "Financial data is stored in this browser.": "اطلاعات مالی در همین مرورگر ذخیره می‌شود.",
  "Financial data is stored on the app server.": "اطلاعات مالی روی سرور برنامه ذخیره می‌شود.",
  "Switching opens the records saved in that location.": "با تغییر این گزینه، اطلاعات ذخیره‌شده در محل دیگر را می‌بینید.",
  "Create backups": "گرفتن بکاپ",
  "Restore backups": "بازیابی بکاپ",
  "Restore finances": "بازیابی اطلاعات مالی",
  "Restore financial backup": "بازیابی بکاپ مالی",
  "Restore destination": "محل بازیابی",
  "Notes or full backup": "بکاپ یادداشت‌ها یا بکاپ کامل",
  "Restores finances to the storage selected under Data and devices.": "اطلاعات مالی در محلی بازیابی می‌شود که در «داده‌ها و دستگاه‌ها» انتخاب کرده‌اید.",
  "Existing records are kept. Missing records are restored.": "اطلاعات فعلی حفظ می‌شود و مواردی که وجود ندارند بازیابی می‌شوند.",
  "Export your backup in Backups. Restore finances uses your selected storage. Notes and full backups open in a separate workspace.": "در بخش بکاپ‌ها خروجی بگیرید. بکاپ مالی در محل ذخیرهٔ انتخابی شما بازیابی می‌شود. بکاپ یادداشت‌ها و بکاپ کامل در فضای کاری جدا باز می‌شوند.",
  "The backup destination changed. Choose the file again.": "محل بازیابی تغییر کرده است. فایل را دوباره انتخاب کنید.",
  "Connect to the internet to restore to the app server.": "برای بازیابی روی سرور برنامه به اینترنت وصل شوید.",
  "Financial backup restored to the app server.": "بکاپ مالی روی سرور برنامه بازیابی شد.",
  "Financial backup restored on this device.": "بکاپ مالی روی این دستگاه بازیابی شد.",
  "Financial backup could not be restored.": "بکاپ مالی بازیابی نشد.",
  "This file has no financial backup records.": "این فایل بکاپ اطلاعات مالی ندارد.",
  "Invalid financial backup.": "بکاپ مالی معتبر نیست.",
  "A backup record conflicts with a different record type.": "یکی از موارد بکاپ با نوع یکی از اطلاعات فعلی تداخل دارد.",
  "A linked transaction is missing its source in this backup.": "اطلاعات مربوط به یکی از تراکنش‌ها در این بکاپ وجود ندارد.",
  "Data and devices": "داده‌ها و دستگاه‌ها",
  "Frequently asked questions": "سؤالات متداول",
  "Your device workspace will be available when you sign in again.": "با ورود دوباره در همین مرورگر، می‌توانید فضای کاری روی دستگاه را باز کنید.",
  "App server": "سرور برنامه",
  "This device only": "فقط روی این دستگاه",
  "Sign in to access your workspace. Choose where to store it under Data and devices.": "برای دسترسی به فضای کاری وارد شوید. محل نگهداری آن را در بخش «داده‌ها و دستگاه‌ها» انتخاب کنید.",
  "As a guest, your data stays in this browser. Sign in to use the app server.": "در حالت مهمان، اطلاعات در همین مرورگر می‌ماند. برای استفاده از سرور برنامه وارد حساب شوید.",
  "Refreshing keeps your data. Clearing this site's data or closing private browsing can erase your device copy.": "با تازه‌کردن صفحه، اطلاعات می‌ماند. پاک کردن داده‌های سایت یا بستن پنجره‌های مرور خصوصی می‌تواند اطلاعات روی این دستگاه را پاک کند.",
  "Where is my financial data saved?": "اطلاعات مالی من کجا ذخیره می‌شود؟",
  "When you sign in, the app server is the default and lets you use the same data across devices. Choose This device only under Data and devices to keep that workspace in this browser.": "پس از ورود، سرور برنامه گزینهٔ پیش‌فرض است و می‌توانید اطلاعاتتان را روی دستگاه‌های دیگر هم ببینید. برای نگه داشتن اطلاعات در همین مرورگر، در «داده‌ها و دستگاه‌ها» گزینهٔ «فقط روی این دستگاه» را انتخاب کنید.",
  "When can my device data be erased?": "اطلاعات روی دستگاه چه وقت پاک می‌شود؟",
  "Refreshing or closing a regular browser window usually keeps your data. Clearing this site's data, deleting the browser profile, or closing the last private window can erase it. A browser may also clear site data when space is low.": "با تازه‌کردن صفحه یا بستن پنجرهٔ عادی مرورگر، اطلاعات معمولاً می‌ماند. پاک کردن داده‌های سایت، حذف پروفایل مرورگر یا بستن آخرین پنجرهٔ خصوصی می‌تواند اطلاعات را پاک کند. بعضی مرورگرها هنگام کمبود فضا هم ممکن است داده‌های سایت را پاک کنند.",
  "What happens when I switch where I save?": "با تغییر محل ذخیره چه می‌شود؟",
  "The server and device workspaces keep their own records. Switching opens the other workspace. Your old records stay where they were, and changes made on this device are not sent to the server.": "سرور و دستگاه هر کدام اطلاعات خودشان را دارند. با تغییر گزینه، فضای دیگر باز می‌شود. اطلاعات قبلی سر جایش می‌ماند و تغییرات فضای دستگاه به سرور فرستاده نمی‌شود.",
  "Can I use my data on another device?": "می‌توانم اطلاعاتم را روی دستگاه دیگری ببینم؟",
  "Sign in with the same account to open your server workspace on another device. For a device workspace, export a backup and restore it on the other device.": "برای دیدن اطلاعات سرور، روی دستگاه دیگر با همان حساب وارد شوید. برای انتقال اطلاعات روی دستگاه، فایل پشتیبان بگیرید و آن را روی دستگاه دیگر وارد کنید.",
  "How do I back up or restore my data?": "چطور پشتیبان بگیرم یا اطلاعاتم را بازیابی کنم؟",
  "How do I change the language or calendar?": "چطور زبان یا تقویم را تغییر بدهم؟",
  "Choose your language under Appearance and your calendar under Calendar. The transaction month follows your calendar choice.": "زبان را در بخش «ظاهر» و تقویم را در بخش «تقویم» انتخاب کنید. فیلتر این ماه در تراکنش‌ها از همان تقویم استفاده می‌کند.",
  "Can I try the app with sample data?": "می‌توانم برنامه را با اطلاعات نمونه امتحان کنم؟",
  "Choose Try demo under Sample data. The demo has its own records. Exit demo to return to your workspace.": "در بخش «داده‌های نمونه»، «امتحان نسخهٔ نمایشی» را بزنید. نسخهٔ نمایشی اطلاعات جداگانه‌ای دارد. با خروج از آن، به فضای کاری خودتان برمی‌گردید.",
  "Why do I only see this month's transactions?": "چرا فقط تراکنش‌های این ماه را می‌بینم؟",
  "Transactions opens with this month selected. Open Filters to pick other dates or clear the dates to see all transactions.": "فهرست تراکنش‌ها با تاریخ این ماه باز می‌شود. در «فیلترها» تاریخ دیگری انتخاب کنید یا تاریخ‌ها را پاک کنید تا همهٔ تراکنش‌ها را ببینید.",
  "About": "دربارهٔ",
  "About DameDast": "معرفی دمِ دست",
  "More info": "توضیح بیشتر",
  "Phone": "گوشی",
  "Tablet": "تبلت",
  "Desktop": "دسکتاپ",
  "Visible on devices": "نمایش در دستگاه‌ها",
  "No components for this device.": "برای این دستگاه کامپوننتی انتخاب نشده است.",
  "Arrange desktop cards here. Phone and tablet layouts fit automatically. Green is phone; yellow is tablet.": "چیدمان دسکتاپ را اینجا تنظیم کن؛ گوشی و تبلت خودکار مرتب می‌شوند. سبز: گوشی؛ زرد: تبلت.",
  "Calendar system": "نوع تقویم",
  "Solar Hijri": "شمسی",
  "Gregorian": "میلادی",
  "First day of week": "شروع هفته",
  "Weekend": "آخر هفته",
  "Iran holidays": "تعطیلات ایران",
  "Holiday source": "منبع تعطیلات",
  "Saturday": "شنبه",
  "Sunday": "یکشنبه",
  "Monday": "دوشنبه",
  "Tuesday": "سه‌شنبه",
  "Wednesday": "چهارشنبه",
  "Thursday": "پنجشنبه",
  "Friday": "جمعه",
  "Thursday and Friday": "پنجشنبه و جمعه",
  "Saturday and Sunday": "شنبه و یکشنبه",
  "Changes the app language and reading direction.": "زبان برنامه و جهت نمایش رابط را تغییر می‌دهد.",
  "Choose light, dark, or follow your device.": "ظاهر روشن، تیره یا هماهنگ با دستگاه را انتخاب کن.",
  "Calendar views and repeating events can use Persian or Gregorian months.": "نمای تقویم و تکرار ماهانهٔ رویدادها می‌تواند شمسی یا میلادی باشد.",
  "Sets the first column in week and month views.": "ستون اولِ نمای هفتگی و ماهانه را مشخص می‌کند.",
  "Marks your non-working days without changing event dates.": "روزهای غیرکاری تو را رنگی می‌کند؛ تاریخ رویدادها تغییر نمی‌کند.",
  "Shows holidays from the dated calendar dataset. Ad-hoc closures are not included.": "تعطیلات ثبت‌شده در دادهٔ همان سال را نشان می‌دهد؛ تعطیلی‌های موردی در آن نیست.",
  "Google identifies your account; records and drawings sync to your app server.": "گوگل هویت تو را تأیید می‌کند؛ اطلاعات و طراحی‌ها در سرور برنامه همگام می‌شوند.",
  "Changes waiting to be accepted by the server.": "تغییرهایی که هنوز سرور آن‌ها را نپذیرفته است.",
  "Copy local records into your signed-in workspace.": "اطلاعات محلی را به فضای حساب واردشده کپی می‌کند.",
  "Full backup": "بکاپ کامل",
  "Export backup": "دریافت بکاپ",
  "Import backup": "بازیابی بکاپ",
  "Restore backup": "بازیابی بکاپ",
  "Includes records, handwritten canvases, images and app preferences in one editable JSON file.": "اطلاعات، سندهای دست‌نوشته، تصاویر و تنظیمات برنامه را در یک فایل JSON قابل ویرایش قرار می‌دهد.",
  "Creates a separate local workspace from a validated backup. Your existing records are kept.": "از بکاپ معتبر یک فضای محلی جدا می‌سازد؛ داده‌های فعلی حفظ می‌شوند.",
  "Background notifications need permission, sign-in and the .NET reminder service.": "اعلان در پس‌زمینه به اجازهٔ اعلان، ورود و سرویس یادآور دات‌نت نیاز دارد.",
  "Install the same web app on your phone or desktop.": "همین برنامهٔ وب را روی گوشی یا کامپیوتر نصب کن.",
  "Signs this device out of your workspace.": "حساب را روی همین دستگاه خارج می‌کند.",
  "Arrange cards, choose colors and control which cards appear on each device. Green is phone; yellow is tablet.": "جای کارت‌ها، رنگ‌ها و دستگاه‌های نمایش هر کارت را تنظیم کن. سبز برای گوشی و زرد برای تبلت است.",
  "Restore creates a separate local workspace. Switch here to return to your other records.": "بازیابی، فضای محلی مستقلی می‌سازد. از اینجا به اطلاعات فضای قبلی برگرد.",
  "Open Google workspace": "باز کردن فضای گوگل",
  "YOUR DAYS, AT A GLANCE": "روزهایت، یک‌جا",
  "Create": "ساختن",
  "Events": "رویدادها",
  "Event": "رویداد",
  "Task": "کار",
  "Description": "توضیحات",
  "Unscheduled tasks": "کارهای بدون تاریخ",
  "Schedule": "زمان‌بندی",
  "All tasks have a date.": "همهٔ کارها تاریخ دارند.",
  "Show on calendar": "نمایش در تقویم",
  "All day": "تمام روز",
  "Today": "امروز",
  "Week": "هفته",
  "Previous": "قبلی",
  "Next": "بعدی",
  "more": "بیشتر",
  "Holiday data is unavailable outside the listed years.": "دادهٔ تعطیلات خارج از سال مشخص‌شده در دسترس نیست.",
  "Go to date": "رفتن به تاریخ",
  "Create calendar item": "رویداد یا کار جدید",
  "Edit calendar item": "ویرایش برنامه",
  "Start date": "تاریخ شروع",
  "End date": "تاریخ پایان",
  "Start time": "ساعت شروع",
  "End time": "ساعت پایان",
  "Type": "نوع",
  "Does not repeat": "بدون تکرار",
  "Repeat until": "پایان تکرار",
  "Monthly repeats follow the calendar chosen when the event is created. Editing changes the entire series.": "تکرار ماهانه از نوع تقویم هنگام ساخت پیروی می‌کند. ویرایش، کل سری را تغییر می‌دهد.",
  "Completed": "انجام‌شده",
  "This occurrence": "همین نوبت",
  "Delete series": "حذف سری",
  "Go": "برو",
  "Sage": "سبز",
  "Blue": "آبی",
  "Purple": "بنفش",
  "Gold": "طلایی",
  "Rose": "صورتی",
  "Teal": "سبزآبی",
  "Preparing full backup…": "در حال آماده‌سازی بکاپ کامل…",
  "Restore a backup copy": "بازیابی یک نسخهٔ بکاپ",
  "Restore": "بازیابی",
  "records": "رکورد",
  "canvases": "بوم",
  "A separate local workspace will be created. Your current records stay untouched.": "یک فضای محلی جدا ساخته می‌شود؛ اطلاعات فعلی حفظ می‌شوند.",
  "Backup copy": "نسخهٔ بکاپ",
  "Backup restored in a separate workspace.": "بکاپ در یک فضای جدا بازیابی شد.",
  "Invalid backup file.": "فایل بکاپ معتبر نیست.",
  "Invalid backup record.": "یکی از رکوردهای بکاپ معتبر نیست.",
  "Invalid backup canvases.": "سندهای دست‌نوشتهٔ بکاپ معتبر نیستند.",
  "This backup is missing a linked canvas.": "یکی از دست‌نوشته‌های یادداشت‌ها در بکاپ وجود ندارد.",
  "The backup exceeds 128 MB. Export canvases separately.": "حجم بکاپ بیشتر از ۱۲۸ مگابایت است؛ از بوم‌ها جداگانه خروجی بگیر.",
  "Resolve canvas conflicts before making a backup.": "پیش از بکاپ، تعارض سند دست‌نوشته را رفع کن.",
  "A canvas is unavailable. Open it online before backing up.": "یک بوم در دسترس نیست؛ قبل از بکاپ آن را با اتصال اینترنت باز کن.",
  "This older backup has no canvas files. A full backup is required.": "این بکاپ قدیمی فایل‌های بوم را ندارد؛ بکاپ کامل لازم است.",
  "Enter a valid calendar event.": "عنوان، تاریخ و تنظیمات برنامه را درست وارد کن.",
  "End time must follow start time.": "زمان پایان باید بعد از شروع باشد.",
  "Choose a valid task date and time.": "تاریخ و ساعت معتبر برای کار انتخاب کن.",
  "Invalid preferences.": "تنظیمات معتبر نیست.",
  "Add event": "افزودن رویداد",
  "Changes save automatically.": "تغییرات خودکار ذخیره می‌شوند."
});

Object.assign(fa,{"Reporting month":"ماه گزارش","Controls the period used by the financial components on your desk.":"بازهٔ گزارش در کامپوننت‌های مالی میز کار را تعیین می‌کند."});

Object.assign(fa, {"Calendar tasks":"کارهای تقویم", "All caught up.":"همه پرداخت شده‌اند.", "No goals yet.":"هنوز هدفی نداری."});

Object.assign(fa,{"Choose valid start and end dates.":"تاریخ شروع و پایان را کامل و معتبر انتخاب کن."});

Object.assign(fa,{"Goals":"هدف‌ها"});

Object.assign(fa, {
  "Edit workbench": "ویرایش میز کار",
  "Enable editing to move, resize and add cards directly on your workbench.": "با فعال‌کردن این گزینه، کادرها را در خود میز کار جابه‌جا کن، تغییر اندازه بده یا اضافه کن.",
  "Choose a background color for your workbench.": "رنگ پس‌زمینهٔ میز کار را انتخاب کن.",
  "Choose color": "انتخاب رنگ",
  "Open workbench": "رفتن به میز کار",
  "Place a whole card inside a region to choose where it appears.": "کادر را کامل داخل یک محدوده بگذار تا دستگاه‌های نمایش آن مشخص شوند.",
  "Green: phone, tablet and desktop": "سبز: موبایل، تبلت و دسکتاپ",
  "Yellow: tablet and desktop": "زرد: تبلت و دسکتاپ",
  "Other cells: desktop only": "بقیهٔ خانه‌ها: فقط دسکتاپ",
  "Changes are saved as you arrange cards.": "تغییرات خودکار ذخیره می‌شوند؛ با ذخیره از حالت ویرایش خارج شو.",
  "Editing": "حالت ویرایش",
});

Object.assign(fa, {
  "To-do": "تودو",
  "Choose which items appear on your calendar. This choice is saved on this device.": "انتخاب کن چه مواردی در تقویم نمایش داده شوند. انتخابت روی این دستگاه ذخیره می‌شود.",
});

Object.assign(fa, {
  'Sign in / sign up': 'ورود / ثبت‌نام',
  'Backups': 'بکاپ‌ها',
  'Notes backup': 'بکاپ یادداشت‌ها',
  'Financial backup': 'بکاپ اطلاعات مالی',
  'Export notes': 'دریافت بکاپ یادداشت‌ها',
  'Export finances': 'دریافت بکاپ مالی',
  'Export everything': 'دریافت بکاپ کامل',
  'Includes notes, handwriting, to-dos, calendar items, reminders and PDF files.': 'همهٔ یادداشت‌ها، دست‌نوشته‌ها، تودوها، رویدادها، یادآوری‌ها و فایل‌های PDF را شامل می‌شود.',
  'Includes accounts, transactions, installments, budgets, assets and financial plans.': 'حساب‌ها، تراکنش‌ها، اقساط، بودجه‌ها، دارایی‌ها و برنامه‌های مالی را شامل می‌شود.',
  'Includes both sections and all app preferences.': 'هر دو بخش و تنظیمات برنامه را یک‌جا دریافت کن.',
  'Preparing backup…': 'در حال آماده‌سازی بکاپ…',
  'Add PDF': 'افزودن PDF',
  'PDF attachments': 'فایل‌های PDF',
  'Remove PDF': 'حذف PDF',
  'PDFs stay on this device and are included in notes backups. Up to 25 MB per file.': 'PDFها روی این دستگاه ذخیره می‌شوند و داخل بکاپ یادداشت‌ها قرار می‌گیرند. هر فایل حداکثر ۲۵ مگابایت.',
  'Choose a valid PDF file (up to 25 MB).': 'یک فایل PDF معتبر با حجم حداکثر ۲۵ مگابایت انتخاب کن.',
  'Invalid PDF attachment.': 'فایل PDF معتبر نیست.',
  'You can attach up to 10 PDFs to a note.': 'به هر یادداشت حداکثر ۱۰ فایل PDF می‌توانی اضافه کنی.',
  'This PDF is unavailable on this device. Restore it from a notes backup.': 'این PDF روی دستگاه موجود نیست؛ آن را از بکاپ یادداشت‌ها بازیابی کن.',
  'This backup is missing a PDF attachment.': 'یکی از فایل‌های PDF در این بکاپ موجود نیست.',
  'Invalid backup section.': 'بخش انتخاب‌شدهٔ بکاپ معتبر نیست.',
  'Loading PDF…': 'در حال باز کردن PDF…',
  'Previous page': 'صفحهٔ قبل',
  'Next page': 'صفحهٔ بعد',
  'Download PDF': 'دریافت PDF',
  'PDF page': 'صفحهٔ PDF',
  'This PDF is password protected.': 'این فایل PDF رمز دارد. برای خواندن، فایل اصلی را دریافت و با رمز باز کن.',
  'The PDF could not be displayed. You can download the original file.': 'نمایش PDF ممکن نشد. می‌توانی فایل اصلی را دریافت کنی.',
});

Object.assign(fa, { 'Zoom in': 'بزرگ‌نمایی', 'Zoom out': 'کوچک‌نمایی', 'Quick actions': 'دسترسی سریع' });

Object.assign(fa, {
  'Other notes': 'سایر یادداشت‌ها',
  'Grid view': 'نمای شبکه‌ای',
  'List view': 'نمای لیستی',
  'Take a note…': 'یادداشت بنویس…',
  'New list': 'چک‌لیست جدید',
  'More items': 'مورد دیگر',
  'Completed items': 'مورد انجام‌شده',
  'No matching notes.': 'یادداشتی پیدا نشد.',
});

Object.assign(fa, {
 'Back to notes': 'بازگشت به یادداشت‌ها', 'Photo': 'عکس', 'Simple calendar': 'تقویم ساده',
 'Google services': 'سرویس‌های گوگل', 'Gmail': 'جیمیل', 'Google Drive': 'درایو',
 'Google Calendar': 'تقویم گوگل', 'Google Meet': 'گوگل میت', 'Google Docs': 'اسناد',
 'Google Sheets': 'کاربرگ‌ها', 'Google Translate': 'مترجم', 'Calendar navigation': 'جابه‌جایی در تقویم',
 'Website link': 'لینک سایت', 'Calculator': 'ماشین‌حساب', 'Random key': 'کلید تصادفی',
 'Clock and date': 'ساعت و تاریخ', 'Desk pet': 'پت میز کار', 'Website address': 'آدرس سایت',
 'Clock style': 'نمای ساعت', 'Digital': 'دیجیتال', 'Analog': 'آنالوگ', 'Time zone': 'منطقهٔ زمانی',
 'Device time': 'زمان دستگاه', 'Tehran': 'تهران', 'Character': 'کاراکتر', 'Cat': 'گربه', 'Robot': 'ربات',
 'Play with pet': 'بازی با پت', 'Say hello': 'سلام کن', 'Calculation': 'محاسبه', 'Length': 'طول', 'Format': 'قالب',
 'Generated key': 'کلید تولیدشده', 'Generate': 'تولید', 'Copy': 'کپی', 'Copied.': 'کپی شد.',
 'Opens in a new tab': 'در تب جدید باز می‌شود', 'Previous month': 'ماه قبل', 'Next month': 'ماه بعد',
 'Generated keys are not saved or synced.': 'کلیدهای تولیدشده ذخیره یا همگام نمی‌شوند.',
 'Select and copy the key.': 'کلید را انتخاب و کپی کن.',
 'Up to 4 photos. Each file up to 5 MB; photos are resized before saving.': 'حداکثر ۴ عکس؛ هر فایل تا ۵ مگابایت. عکس‌ها پیش از ذخیره کوچک و فشرده می‌شوند.',
 'Choose a photo in card settings.': 'یک عکس برای این بخش انتخاب کن.',
 'Add a website address in card settings.': 'آدرس سایت را در تنظیمات بخش وارد کن.',
 'Enter a valid http or https link.': 'یک لینک معتبر با http یا https وارد کن.',
 'Invalid component settings.': 'تنظیمات بخش معتبر نیست.',
 'Choose a PNG, JPEG or WebP image up to 5 MB.': 'یک عکس PNG، JPEG یا WebP تا ۵ مگابایت انتخاب کن.',
 'Choose an image smaller than 24 megapixels.': 'عکسی کوچک‌تر از ۲۴ مگاپیکسل انتخاب کن.',
 'This image could not be made small enough. Choose another image.': 'فشرده‌سازی این عکس کافی نبود؛ عکس دیگری انتخاب کن.',
 'Enter a valid calculation.': 'یک عبارت محاسباتی معتبر وارد کن.',
 'Cannot divide by zero.': 'تقسیم بر صفر ممکن نیست.',
 'Choose a key length from 16 to 128.': 'طول کلید را بین ۱۶ تا ۱۲۸ انتخاب کن.',
});

Object.assign(fa, {'You can add up to 4 photos to your workbench.': 'می‌توانی حداکثر ۴ عکس به میز کار اضافه کنی.'});

Object.assign(fa, {
 'Drawings': 'طراحی‌ها', 'Search drawings': 'جست‌وجوی طراحی‌ها', 'Search tasks': 'جست‌وجوی تسک‌ها',
 'New task': 'تسک جدید', 'No tasks yet.': 'هنوز تسکی ثبت نشده است.',
 'Search the web': 'در وب جست‌وجو کن…', 'Search with Google': 'جست‌وجو با گوگل', 'Quick access': 'دسترسی سریع',
 'Everyday tools': 'ابزارهای روزمره', 'Writing and planning': 'نوشتن و برنامه‌ریزی', 'Finances': 'امور مالی',
 'Components': 'بخش‌ها', 'A little company': 'همراه کوچک تو', 'Show on devices': 'نمایش در دستگاه‌ها',
 'Includes notes, drawings, tasks, calendar items and reminders.': 'یادداشت‌ها، طراحی‌ها، تسک‌ها، رویدادهای تقویم و یادآوری‌ها را شامل می‌شود.',
});

Object.assign(fa, {
  'Projects':'پروژه‌ها', 'Project':'پروژه', 'New project':'پروژهٔ جدید', 'Project name':'نام پروژه',
  'No project':'بدون پروژه', 'All projects':'همهٔ پروژه‌ها', 'Open project':'باز کردن پروژه',
  'Project spending':'هزینهٔ پروژه', 'New expense':'هزینهٔ جدید', 'Add existing item':'افزودن مورد موجود',
  'Choose an item':'یک مورد انتخاب کن', 'Remove from project':'جدا کردن از پروژه', 'items':'مورد',
  'Create a project to keep related work together.':'برای نگه‌داشتن کارهای مرتبط در یک جا، پروژه بساز.',
  'This project is empty.':'هنوز موردی در این پروژه نیست.',
  'Choose an existing project.':'یک پروژهٔ موجود انتخاب کن.', 'Enter a valid description.':'توضیح معتبر وارد کن.',
  'Move records out of this project before deleting it.':'پیش از حذف پروژه، موارد آن را به پروژهٔ دیگر یا خارج از پروژه منتقل کن.',
  'Routines':'روتین‌ها', 'New routine':'روتین جدید', 'Routine name':'نام روتین', 'Times per week':'چند بار در هفته',
  'this week':'در این هفته', 'Weekly progress':'درصد تحقق هفتگی', 'Log today':'ثبت امروز', 'Undo today':'لغو ثبت امروز',
  'Set a weekly goal for exercise, language or reading.':'برای ورزش، زبان یا مطالعه هدف هفتگی تعیین کن.',
  'Choose a weekly target from 1 to 7.':'هدف هفتگی را بین ۱ تا ۷ انتخاب کن.',
  'This habit date is invalid or already recorded.':'این تاریخ برای روتین معتبر نیست یا قبلاً ثبت شده است.',
  'Saved links':'لینک‌های ذخیره‌شده', 'Save link':'ذخیرهٔ لینک', 'Selected excerpt':'بخش انتخاب‌شده',
  'Tags (comma separated)':'تگ‌ها (با ویرگول جدا کن)', 'Read later':'بعداً بخوانم',
  'Save a link and an excerpt for later.':'لینک و بخشی از مقاله را برای بعد ذخیره کن.',
  'Enter a valid link, excerpt and tags.':'لینک، متن انتخاب‌شده و تگ‌های معتبر وارد کن.',
  'Needs your attention':'نیاز به توجه تو', 'Spending increased':'خرج‌هایی که بیشتر شده‌اند',
  'Compared with':'در مقایسه با', 'Adjust budget':'اصلاح بودجه', 'Set budget':'تعیین بودجه',
  'Overdue tasks':'تسک‌های عقب‌افتاده', 'Change due date':'تغییر موعد', 'Next week payments':'پرداخت‌های هفتهٔ بعد',
  'No spending increases.':'خرجی بیشتر از ماه قبل نشده.', 'No overdue tasks.':'تسک عقب‌افتاده نداری.',
  'No payments next week.':'هفتهٔ بعد پرداختی نداری.', 'Search everywhere':'جست‌وجو در همه‌جا',
  'Search notes, tasks, transactions, reminders, links and pages.':'در یادداشت‌ها، تسک‌ها، تراکنش‌ها، یادآورها، لینک‌ها و صفحات بگرد.',
  'For example: rent':'مثلاً: اجاره', 'Page':'صفحه', 'No results.':'نتیجه‌ای پیدا نشد.',
  'Note tabs':'تب‌های یادداشت',
  'Pin tab':'پین کردن تب', 'Unpin tab':'برداشتن پین تب', 'Close tab':'بستن تب', 'Write':'نوشتن', 'Preview':'پیش‌نمایش',
  'Type / to add a block':'برای افزودن بلوک / بزن', 'Heading':'تیتر', 'Checklist':'چک‌لیست', 'Code':'کد',
  'Quote':'نقل‌قول', 'Collapsible section':'بخش بازوبسته‌شونده',
  'Choose account':'انتخاب حساب', 'Payment date':'تاریخ پرداخت', 'Reverse payment?':'پرداخت برگردانده شود؟',
  'This settles the installment and records one account expense.':'قسط تسویه و یک هزینه در حساب انتخاب‌شده ثبت می‌شود.',
  'Recording a payment creates an expense in the selected account. Reversing it removes that expense.':'ثبت پرداخت یک هزینه در حساب انتخاب‌شده می‌سازد. لغو پرداخت، همان هزینه را حذف می‌کند.',
  'The linked expense will be removed and the account balance restored.':'هزینهٔ مرتبط حذف می‌شود و موجودی حساب برمی‌گردد.',
  'This historical paid flag has no linked transaction.':'این پرداخت قدیمی تراکنش مرتبط ندارد.',
  'Edit or reverse this payment from its installment.':'این پرداخت را از قسط مرتبط ویرایش یا لغو کن.',
  'Reverse this payment before deleting the installment.':'پیش از حذف قسط، پرداخت آن را لغو کن.',
  'Choose an account and payment date.':'حساب و تاریخ پرداخت را انتخاب کن.',
  'Review saved clips':'مرور مقاله‌های ذخیره‌شده', 'Review and save':'بررسی و ذخیره', 'No saved clips.':'مقالهٔ جدیدی در افزونه نیست.',
  'Import from extension':'دریافت از افزونه', 'Connect the extension to this app URL, then reload this page.':'افزونه را به آدرس این برنامه وصل کن و صفحه را دوباره باز کن.',
  'Sat':'ش', 'Sun':'ی', 'Mon':'د', 'Tue':'س', 'Wed':'چ', 'Thu':'پ', 'Fri':'ج',
});

Object.assign(fa, {"Start date must include the existing habit history.":"تاریخ شروع باید سابقهٔ ثبت‌شدهٔ روتین را هم پوشش دهد.","This also deletes the habit history.":"سابقهٔ ثبت روزانهٔ این روتین هم حذف می‌شود."});

Object.assign(fa, {
  "items to review": "مورد نیاز به بررسی",
  "Everything is up to date.": "همه چیز مرتب است.",
  "Reschedule or complete your tasks": "موعد کارها را تغییر بده یا انجامشان بده",
  "Includes notes, tasks, projects, habits, saved links and reminders.": "یادداشت‌ها، تسک‌ها، پروژه‌ها، روتین‌ها، لینک‌های ذخیره‌شده و یادآوری‌ها را شامل می‌شود.",
});

Object.assign(fa, {
  "Select date": "انتخاب تاریخ", "Enter a valid date.": "تاریخ معتبر وارد کن.",
  "Scroll to choose; click a value to type.": "با کشیدن یا اسکرول انتخاب کن؛ در دسکتاپ روی مقدار بزن و بنویس.",
  "Newest first": "جدیدترین تاریخ", "Oldest first": "قدیمی‌ترین تاریخ", "Highest amount": "بیشترین مبلغ", "Lowest amount": "کمترین مبلغ", "Sort by": "مرتب‌سازی", "Filters": "فیلترها",
  "Your assistant": "دستیار تو", "Unread": "خوانده‌نشده", "Read": "خوانده‌شده",
  "Review reminder": "دیدن یادآوری", "Review payment": "بررسی پرداخت", "Review goal": "دیدن هدف",
  "A reminder for you.": "یک یادآوری برای تو.", "A payment needs your attention.": "زمان بررسی این پرداخت رسیده.", "Review your goal progress.": "پیشرفت این هدف را مرور کن.",
  "New reminders and payments will appear here.": "یادآوری‌ها و پرداخت‌های تازه اینجا نمایش داده می‌شوند.", "There are no notifications yet.": "هنوز اعلانی نداری.",
  "Refreshing…": "در حال تازه‌سازی…", "Data and notifications refreshed.": "اطلاعات و اعلان‌ها به‌روز شدند.",
  "Data refreshed. Live prices are unavailable.": "اطلاعات تازه شد؛ قیمت‌های زنده در دسترس نیستند.", "Offline. Showing saved data.": "آفلاین هستی؛ اطلاعات ذخیره‌شده نمایش داده می‌شود.",
});

Object.assign(fa, {"Clear":"پاک کردن"});

Object.assign(fa, {
  "Installments and fixed expenses": "اقساط و هزینه‌های ثابت",
  "Installment": "قسط", "All types": "همهٔ انواع", "No items for this type.": "موردی از این نوع ثبت نشده است.",
  "Fixed expenses are shown for the selected month. Installments include all scheduled dates.": "هزینه‌های ثابت برای ماه انتخاب‌شده نمایش داده می‌شوند؛ اقساط شامل همهٔ موعدها هستند.",
});

Object.assign(fa, {
  "Assets":"دارایی‌ها", "Asset":"دارایی", "All assets":"همهٔ دارایی‌ها", "Performance":"عملکرد دارایی", "Import and sync":"افزونه و همگام‌سازی",
  "Known asset value":"ارزش مشخص دارایی‌ها", "Current value (toman)":"ارزش فعلی (تومان)",
});

Object.assign(fa, {"New payment":"پرداخت جدید"});

Object.assign(fa, {"Selected prices":"قیمت‌های انتخابی", "Choose between 1 and 8 prices.":"بین ۱ تا ۸ قیمت انتخاب کن."});

Object.assign(fa, {
 "Repeat":"تکرار", "Does not repeat":"بدون تکرار", "Number of payments (optional)":"تعداد پرداخت‌ها (اختیاری)", "No end":"بدون پایان",
 "Leave the count empty to repeat every month without an end date.":"برای تکرار ماهانه بدون پایان، تعداد را خالی بگذار.", "Choose 1 to 100 payments.":"تعداد پرداخت را بین ۱ تا ۱۰۰ وارد کن.",
 "Date and amount filters":"فیلتر بازهٔ زمانی و مبلغ", "From date":"از تاریخ", "To date":"تا تاریخ", "Select Persian date":"انتخاب تاریخ شمسی",
 "Minimum amount (toman)":"حداقل مبلغ (تومان)", "Maximum amount (toman)":"حداکثر مبلغ (تومان)", "No minimum":"بدون حداقل", "No maximum":"بدون حداکثر", "Clear filters":"پاک کردن فیلترها",
 "The start date must be before the end date.":"تاریخ شروع نباید بعد از تاریخ پایان باشد.", "The minimum amount must not exceed the maximum.":"حداقل مبلغ نباید بیشتر از حداکثر باشد.",
 "Fixed expenses repeat in the selected date range, or the selected month when no range is entered.":"تکرار هزینه‌های ثابت در بازهٔ تاریخ انتخابی نمایش داده می‌شود؛ بدون بازه، ماه انتخاب‌شده ملاک است.", "Results":"نتیجه", "Pages":"صفحه‌ها",
});

Object.assign(fa, {"Expected payments":"پرداخت‌های مورد انتظار"});

Object.assign(fa, {"Resize card":"تغییر اندازهٔ بلوک"});

Object.assign(fa, {"Date filters":"فیلتر تاریخ", "Amount filters":"فیلتر مبلغ"});

Object.assign(fa, {
 'Total assets':'کل دارایی‌ها', 'Portfolio value':'ارزش سبد دارایی', 'Including receivables and locked assets':'شامل طلب‌ها و دارایی‌های بلوکه‌شده', 'Funds awaiting release':'مبالغ در انتظار آزادسازی', 'Remaining after repayments':'مانده پس از بازپرداخت', 'Portfolio allocation':'ترکیب سبد دارایی', 'Asset status':'وضعیت دارایی‌ها', 'Available assets':'دارایی‌های در دسترس', 'Other assets':'سایر دارایی‌ها', 'Total value':'ارزش کل', 'Unit value':'ارزش هر واحد', 'Actions':'عملیات', 'No valued assets yet.':'هنوز دارایی ارزش‌گذاری‌شده‌ای وجود ندارد.', 'Asset value trend':'روند ارزش دارایی', 'Select asset':'انتخاب دارایی', 'Three months':'سه‌ماهه', 'No assets yet.':'هنوز دارایی ثبت نشده است.', 'Add at least two dated valuations to see the trend.':'برای نمایش روند، حداقل دو ارزش‌گذاری تاریخ‌دار ثبت کن.', 'Add an asset to see its value trend.':'برای نمایش روند ارزش، یک دارایی اضافه کن.', 'Based on recorded valuations and available market observations.':'براساس ارزش‌گذاری‌های تاریخ‌دار و قیمت‌های ثبت‌شده.', 'Performance and progress':'عملکرد و پیشرفت', 'Receivables collected':'بازپرداخت طلب‌ها', 'Locked funds released':'آزادسازی دارایی‌های بلوکه‌شده', 'Receivables show the remaining unpaid balance.':'طلب‌ها با ماندهٔ پس از بازپرداخت نمایش داده می‌شوند.'
});

Object.assign(fa, {'Holdings':'فهرست دارایی‌ها'});

Object.assign(fa, {'Number display':'نمایش اعداد','Persian digits':'ارقام فارسی (۱۲۳)','English digits':'ارقام انگلیسی (123)','Follow app language':'مطابق زبان برنامه','Choose Persian or English digits independently of the app language.':'ارقام فارسی یا انگلیسی را مستقل از زبان برنامه انتخاب کن.','Search menu':'جستجو'});

Object.assign(fa, {'Amounts in toman':'مبالغ به تومان','Current quantity':'مقدار فعلی','Locked value (toman)':'ارزش بلوکه (تومان)','Invalid imported asset.':'اطلاعات دارایی واردشده معتبر نیست.'});

Object.assign(fa, {'Profit / loss':'سود / زیان','Profit / loss chart':'نمودار سود و زیان','Received assets':'دارایی‌های دریافتی','Add selected assets':'افزودن انتخاب‌شده‌ها','No asset rows were received.':'دارایی‌ای از افزونه دریافت نشد.'});

Object.assign(fa, {'Select all':'انتخاب همه'});

Object.assign(fa, {'Budget limit':'بودجهٔ تعیین‌شده','Historical comparison':'مقایسهٔ عملکرد','Advancing instruments':'نمادهای صعودی','Declining instruments':'نمادهای نزولی','Net cash flow':'خالص جریان پول','Capture selected holdings from your financial sites.':'دارایی‌های انتخابی را از سایت‌های مالی خودت دریافت کن.'});

Object.assign(fa, {'All accounts':'همهٔ حساب‌ها','Instrument':'نماد','Updated':'به‌روزرسانی','Progress':'پیشرفت','Return':'بازده','Change':'تغییر'});

Object.assign(fa, {'Filtered transactions':'تراکنش‌های فیلترشده'});

Object.assign(fa, {
 "Request an instrument":"درخواست افزودن نماد", "Instrument name or symbol":"نام یا نماد", "Request details (optional)":"توضیحات (اختیاری)",
 "Submit request":"ثبت درخواست", "Sign in to request an instrument.":"برای ثبت درخواست نماد وارد حساب شو.",
 "Enter a symbol or name between 1 and 120 characters.":"نام یا نماد را بین ۱ تا ۱۲۰ نویسه وارد کن.",
 "Choose a market category.":"گروه بازار را انتخاب کن.", "Keep the request details within 1000 characters.":"توضیحات درخواست باید حداکثر ۱۰۰۰ نویسه باشد.",
 "This instrument is already in the market.":"این نماد از قبل در بازار موجود است.", "Could not submit the instrument request. Try again.":"درخواست نماد ثبت نشد؛ دوباره تلاش کن.",
 "Too many requests. Try again later.":"تعداد درخواست‌ها زیاد است؛ کمی بعد دوباره تلاش کن.",
});

Object.assign(fa, {
 'Portfolio value trend':'روند ارزش کل سبد',
 'Enter the amount actually received. Later market prices do not change this transfer.':'مبلغی را که واقعاً دریافت می‌کنی وارد کن. تغییر قیمت بازار پس از آزادسازی، این انتقال را تغییر نمی‌دهد.',
 'Choose asset categories to see the portfolio allocation.':'برای نمایش ترکیب سبد، دسته‌بندی دارایی‌ها را انتخاب کن.',
 'Asset category':'دسته‌بندی دارایی',
 'Choose asset category':'انتخاب دسته‌بندی دارایی',
 'Assets awaiting a category':'دارایی در انتظار دسته‌بندی',
 'Uncategorized assets remain in your totals and Holdings. Choose their category to include them in this chart; percentages currently cover categorized assets only.':'دارایی‌های بدون دسته‌بندی در مجموع و فهرست دارایی‌ها حفظ شده‌اند. دستهٔ آن‌ها را انتخاب کن تا به نمودار اضافه شوند؛ درصدهای فعلی فقط مربوط به دارایی‌های دسته‌بندی‌شده است.',
 'Variable-value asset':'دارایی با ارزش متغیر',
 'A locked asset can still change in value. Choose its market symbol and record the quantity you hold.':'بلوکه بودن، ارزش دارایی را ثابت نمی‌کند. نماد و مقدار دارایی را انتخاب کن تا ارزش روز آن محاسبه شود.',
 'Enter a current value or wait for market prices.':'ارزش فعلی را وارد کن یا منتظر دریافت قیمت بازار بمان.',
 'Each day shows the combined value of all portfolio assets, including variable-value locked holdings. The latest known valuation is carried forward until a new one is recorded.':'هر روز، جمع ارزش تمام دارایی‌های سبد، از جمله دارایی‌های بلوکه با ارزش متغیر، نمایش داده می‌شود. آخرین ارزش معلوم تا ثبت ارزش جدید حفظ می‌شود.',
 'The net sum of the profit and loss amounts shown in Holdings. Assets without a known purchase cost or valuation are excluded.':'جمع خالص سودها و زیان‌های نمایش‌داده‌شده در فهرست دارایی است. دارایی‌هایی که بهای خرید یا ارزش آن‌ها معلوم نیست در این جمع محاسبه نمی‌شوند.',

 'Record values for every asset at two or more times to see the portfolio trend.':'برای نمایش روند کل سبد، ارزش همهٔ دارایی‌ها در دست‌کم دو زمان لازم است.',
 'Add assets to see the portfolio trend.':'برای نمایش روند کل سبد، دارایی اضافه کن.',
 'Based on the latest recorded value of every portfolio asset.':'براساس آخرین ارزش ثبت‌شدهٔ هر دارایی در سبد.',
});

Object.assign(fa, {
 'Total value (toman)':'ارزش کل (تومان)', 'Release to an account':'آزادسازی به حساب', 'Receiving account':'حساب مقصد',
 'Saving releases the full amount into this account as a transfer.':'با ذخیره، کل مبلغ به این حساب منتقل و دارایی آزاد می‌شود.',
 'Create an account before releasing this asset.':'برای آزادسازی دارایی ابتدا یک حساب بساز.', 'Asset release':'آزادسازی دارایی',
 'Release overdue':'موعد آزادسازی گذشته', 'This locked asset is due for release.':'موعد آزادسازی این دارایی بلوکه‌شده رسیده است.',
 'Choose an account to release this asset.':'حساب مقصد آزادسازی را انتخاب کن.', 'Save the locked asset before releasing it.':'ابتدا دارایی بلوکه‌شده را ذخیره کن.',
 'Manage this transfer from its locked asset.':'این انتقال به آزادسازی دارایی بلوکه‌شده متصل است.',
 'This release transaction is already in use.':'تراکنش آزادسازی قبلاً استفاده شده است.',
 'Reverse the release before deleting or changing the asset type.':'پیش از حذف یا تغییر نوع دارایی، آزادسازی را برگردان.',
 'Reverse the release before replacing its transfer.':'پیش از جایگزینی انتقال، آزادسازی را برگردان.',
});

Object.assign(fa, {'Creating an asset does not change account balances; releasing it transfers the amount to your account.':'ثبت دارایی موجودی حساب‌ها را تغییر نمی‌دهد؛ آزادسازی، مبلغ را به حساب انتخابی منتقل می‌کند.'});

Object.assign(fa, { Turquoise: "فیروزه‌ای", Purple: "بنفش", "Dark blue": "آبی تیره", Blue: "آبی", Gray: "خاکستری", Default: "پیش‌فرض" });

Object.assign(fa, {
 'My total asset value':'ارزش کل دارایی من', 'Asset type':'نوع دارایی',
 'Overall profit / loss':'سود یا زیان کلی', 'Locked assets and receivables':'بلوکه‌شده و طلب‌ها',
 'Funds awaiting release or repayment':'در انتظار آزادسازی یا بازپرداخت',
 'Record purchase costs for all assets to see overall profit or loss.':'برای نمایش سود یا زیان کلی، بهای خرید همهٔ دارایی‌ها را ثبت کن.'
});

Object.assign(fa, { Fandoghi:'فندقی', 'Call Fandoghi home':'فندقی را به خانه صدا کن', 'Send Fandoghi home':'فندقی، برو خانه و قایم شو', 'Call Fandoghi outside':'فندقی، بیا بیرون' });

Object.assign(fa, { 'Dollar assets':'دلار', 'Gold assets':'طلا', 'Stock market':'بورس', 'Cryptocurrencies':'ارزهای دیجیتال', 'Cash assets':'نقد' });

Object.assign(fa, {'Cash includes the current balance of all your accounts. Captured cash rows are replaced by this account total.':'نقد شامل موجودی فعلی همهٔ حساب‌هاست. ردیف‌های نقدِ دریافت‌شده از منابع، با این مجموع حساب‌ها جایگزین می‌شوند.'});

Object.assign(fa, {'Bank / account name':'نام بانک یا حساب'});

Object.assign(fa, {
  "USD / PLUME": "دلار / PLUME",
  "Username": "نام کاربری",
  "Password": "رمز عبور",
  "Sign in": "ورود",
  "Sign in with password": "ورود با نام کاربری و رمز عبور",
  "Add username": "افزودن نام کاربری",
  "Add password": "افزودن رمز عبور",
  "To set up a username and password, sign in with Google first.": "برای افزودن نام کاربری و رمز عبور، اول با گوگل وارد شو.",
  "Sign in with Google again to set up a username and password.": "برای افزودن نام کاربری و رمز عبور، دوباره با گوگل وارد شو.",
  "Username and password setup requires the DameDast server.": "افزودن نام کاربری و رمز عبور به اتصال به سرور دمِ دست نیاز دارد.",
  "Add username and password": "افزودن نام کاربری و رمز عبور",
  "Use 3–48 English letters, numbers, dots, underscores or hyphens for the username.": "نام کاربری باید ۳ تا ۴۸ نویسه و شامل حروف انگلیسی، عدد، نقطه، خط تیره یا زیرخط باشد.",
  "Use at least 12 characters for the password.": "برای رمز عبور حداقل ۱۲ نویسه وارد کن.",
  "Username and password saved.": "نام کاربری و رمز عبور ذخیره شد.",
  "Too many attempts. Try again in a minute.": "تعداد تلاش‌ها زیاد است. یک دقیقه دیگر دوباره امتحان کن.",
  "This username is unavailable or your account already has a password.": "این نام کاربری در دسترس نیست یا برای حسابت قبلاً رمز عبور تنظیم شده است.",
  "The username or password is incorrect.": "نام کاربری یا رمز عبور اشتباه است.",
  "Could not complete the request.": "انجام درخواست ممکن نشد."
});

Object.assign(fa, {
 "Investment account": "حساب سرمایه‌گذاری",
 "No account withdrawal": "بدون برداشت از حساب",
 "Choose an investment account and enter the whole-toman purchase cost.": "حساب سرمایه‌گذاری و بهای خرید به تومان کامل را وارد کن.",
 "Edit this investment from its asset.": "این سرمایه‌گذاری را از دارایی مربوط به آن ویرایش کن.",
 "Remove the investment account before deleting or changing this asset.": "قبل از حذف یا تغییر نوع دارایی، حساب سرمایه‌گذاری را از آن بردار."
});

Object.assign(fa, {"Transfers between accounts are unavailable.": "انتقال بین حساب‌ها غیرفعال است."});

Object.assign(fa, {"Choose category": "انتخاب دسته‌بندی"});

Object.assign(fa, {
 "Sign in to account": "ورود به حساب کاربری",
 "Administration": "مدیریت",
 "Show more": "نمایش بیشتر",
 "Delete all category budgets?": "همهٔ سقف‌های بودجه حذف شوند؟",
 "Ascending": "صعودی",
 "Descending": "نزولی",
 "Delete this budget?": "این بودجه حذف شود؟",
 "This budget has transactions.": "بودجهٔ این دسته تراکنش دارد و قابل حذف نیست.",
 "This category has transactions.": "این دسته‌بندی تراکنش دارد و قابل حذف نیست.",
 "Delete this category?": "این دسته‌بندی حذف شود؟",
 "Its unused budget will also be deleted.": "بودجهٔ بدون تراکنشِ این دسته هم حذف می‌شود.",
 "Project income (toman)": "درآمد پروژه (تومان)",
 "Project expenses (toman)": "هزینهٔ پروژه (تومان)",
 "Number of users": "تعداد کاربر",
 "Enter valid project totals and user count.": "درآمد، هزینه و تعداد کاربر معتبر وارد کن.",
 "Only one stopwatch card is allowed.": "یک کارت استاپ‌واچ و تایمر کافی است.",
 "Add section": "افزودن بخش",
 "Section name": "نام بخش",
 "Enter a unique section name.": "یک نام غیرتکراری برای بخش وارد کن.",
 "Essay": "انشا",
 "Vocabulary": "کلمات زبان",
 "Specialized study": "مطالعهٔ تخصصی",
 "Language lesson": "جزوهٔ زبان",
 "Within budget": "در محدوده بودجه",
 "Over budget": "بیش از بودجه",
 "Category limits": "سقف دسته‌بندی‌ها",
 "Total budget": "کل بودجه",
 "Share of total budget": "سهم از کل بودجه",
 "Create your own project space.": "فضای پروژهٔ خودت را بساز."
});

Object.assign(fa, {"Daily change": "تغییر امروز"});

Object.assign(fa, {
 "Confirm password": "تکرار رمز عبور",
 "Passwords do not match.": "رمزهای عبور یکسان نیستند.",
 "Register": "ثبت"
});
