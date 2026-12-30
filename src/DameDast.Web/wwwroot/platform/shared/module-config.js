const baseSettings = [
  ["account", "user", "User account"], ["appearance", "sun", "Appearance"],
  ["notifications", "bell", "Notification settings"], ["companions", "workbench", "Companions"], ["backups", "download", "Backups"],
  ["devices", "connected", "Data and devices"],
];
const configs = {
  dastpor: {
    home: "moduleHome", homeHref: "#home", icon: "wallet", title: ["DastPor", "دست‌پر"], caption: ["Your finances, at a glance", "دستیار مالی شما"],
    groups: [
      ["", "", [["moduleHome", "overview", "Overview", "نمای کلی"]]],
      ["Financial management", "مدیریت مالی", [["transactions", "transactions", "Transactions", "تراکنش‌ها"], ["accounts", "accounts", "Accounts", "حساب‌ها"], ["installments", "installments", "Installments", "اقساط"]]],
      ["Assets and planning", "دارایی و برنامه‌ریزی", [["budgets", "budgets", "Budgets", "بودجه‌بندی"], ["savings", "goals", "Financial goals", "اهداف مالی"], ["assets", "assets", "Investments", "سرمایه‌گذاری"]]],
      ["Market", "بازار", [["market", "market", "Market", "بازار"]]],
      ["Reports", "گزارش‌ها", [["reports", "reports", "Reports", "گزارش‌ها"]]],
    ],
    mobile: ["moduleHome", "transactions", "accounts"], notifications: ["installments", "goals", "checks"],
    navArtwork: {
      transactions: "/DastPor/icons/transactions.svg",
      accounts: "/DastPor/icons/accounts-hd.svg",
      installments: "/DastPor/icons/Agsat.svg",
      budgets: "/DastPor/icons/Bodje.svg",
      savings: "/DastPor/icons/Hadaf.svg",
      assets: "/DastPor/icons/Sarmaye-gozari.svg",
      market: "/DastPor/icons/Bazar.svg",
      reports: "/DastPor/icons/analytics-hd.svg",
    },
  },
  sarosamoon: {
    home: "moduleHome", homeHref: "#home", icon: "tasks", title: ["SarOSamoon", "سر و سامان"], caption: ["Plan and track your day", "برنامه‌ریزی و پیگیری روزمره"],
    groups: [
      ["", "", [["moduleHome", "overview", "Overview", "نمای کلی"]]],
      ["Daily planning", "برنامه‌ریزی روزانه", [["tasks", "tasks", "Tasks", "کارها"], ["calendar", "calendar", "Calendar", "تقویم"], ["routines", "habits", "RoozBeRooz", "روزبه‌روز"], ["reminders", "bell", "Reminders", "یادآوری‌ها"]]],
      ["Notes and projects", "یادداشت و پروژه‌ها", [["notes", "notes", "Notes", "یادداشت‌ها"], ["projects", "projects", "Projects", "پروژه‌ها"], ["goals", "goals", "Goals", "هدف‌ها"], ["habits", "habits", "Habits", "عادت‌ها"]]],
    ],
    mobile: ["moduleHome", "tasks", "notes"], notifications: ["reminders", "tasks"],
    extraSettings: [["week", "calendar", "This week"], ["notes", "notes", "Notes settings"], ["calendar", "calendar", "Calendar"]],
  },
  sarzaboon: {
    home: "languageVocabulary", homeHref: "#languageVocabulary", icon: "learning", title: ["SarZaboon", "سرزبون"], caption: ["Language learning", "یادگیری زبان"],
    groups: [
      ["Language learning", "یادگیری زبان", [["languageVocabulary", "languageVocabulary", "Vocabulary", "واژگان"], ["languageLessons", "languageLessons", "Grammar", "گرامر"], ["flashcards", "flashcards", "Flashcards", "فلش‌کارت‌ها"], ["languageEssays", "languageEssays", "Writing", "نوشتن"]]],
      ["Planning and progress", "برنامه‌ریزی و پیشرفت", [["learning", "learning", "Learning plan", "برنامهٔ یادگیری"], ["languageProgress", "reports", "Learning progress", "پیشرفت یادگیری"]]],
    ],
    mobile: ["languageVocabulary", "languageLessons", "flashcards"], notifications: ["reminders"],
    extraSettings: [["week", "calendar", "This week"]],
  },
};
export const hasModuleNavigation = key => Object.hasOwn(configs, key);
export const usesModuleNavigation = (key, page) => hasModuleNavigation(key) && page !== "workspace";
export const moduleConfig = key => configs[key];
export const moduleSettingsSections = key => [...baseSettings.slice(0, 3), ...(configs[key]?.extraSettings || []), ...baseSettings.slice(3)];
export const resolveModuleSettingsSection = (key, value) => moduleSettingsSections(key).some(([id]) => id === value) ? value : "account";



