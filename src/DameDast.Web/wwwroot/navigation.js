export const navigationGroups = [
  { id: "learning", label: "Learning hub", color: "#b78a43", items: ["learning"] },
  { id: "language", label: "Language", color: "#a47bc4", items: ["languageEssays", "languageLessons", "languageVocabulary"] },
  {
    id: "money",
    label: "Money",
    color: "#367c61",
    items: ["transactions", "accounts", "budgets", "installments"],
  },
  {
    id: "planning",
    label: "Plan & remember",
    color: "#658dc4",
    items: ["notes", "projects", "habits", "bookmarks", "calendar", "tasks", "reminders", "goals"],
  },
  {
    id: "investing",
    label: "Investing",
    color: "#a47bc4",
    items: ["assets", "market", "suggestions"],
  },
];
export function navigationColor(page) {
  return navigationGroups.find(group => group.items.includes(page))?.color;
}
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
