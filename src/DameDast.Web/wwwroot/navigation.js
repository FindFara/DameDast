export const navigationGroups = [
  { id: "learning", label: "Learning", items: ["learning"] },
  { id: "language", label: "Language", items: ["languageEssays", "languageLessons", "languageVocabulary"] },
  {
    id: "money",
    label: "Money",
    items: ["transactions", "accounts", "budgets", "installments"],
  },
  {
    id: "planning",
    label: "Plan & remember",
    items: ["notes", "projects", "habits", "bookmarks", "calendar", "tasks", "reminders", "goals"],
  },
  {
    id: "investing",
    label: "Investing",
    items: ["assets", "market"],
  },
];
export const plannerPages = [
  "organizer",
  "notes",
  "projects",
  "habits",
  "bookmarks",
  "calendar",
  "tasks",
  "reminders",
  "goals",
];

export const resolveLearningRoute = page => ["weeklyPlan", "developmentStudy"].includes(page) ? "learning" : page;

// Retain saved links while showing only the combined destinations in navigation.
export const resolveFinanceRoute = page => page === 'monthlyExpenses' ? 'installments' : ['receivables','locked','connected'].includes(page) ? 'assets' : page;
