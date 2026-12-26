import today from "./components/today.js";
import tasks from "./components/tasks.js";
import notes from "./components/notes.js";
import goals from "./components/goals.js";
import reminders from "./components/reminders.js";
import dailyProgress from "./components/daily-progress.js";
import habits from "./components/habits.js";
import routines from "./components/routines.js";
import routinesToday from "./components/routines.today.js";
import routinesProgress from "./components/routines.progress.js";
import routinesStreak from "./components/routines.streak.js";
const components = Object.freeze({
  "today":today,
  "tasks":tasks,
  "notes":notes,
  "goals":goals,
  "reminders":reminders,
  "daily-progress":dailyProgress,
  "habits":habits,
  "routines":routines,
  "routines.today":routinesToday,
  "routines.progress":routinesProgress,
  "routines.streak":routinesStreak
});
export function productivityWidgets(key,c) { return Object.hasOwn(components,key) ? components[key](c) : ""; }
