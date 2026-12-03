import { validIso, monthOf, monthBounds } from "./calendar.js";
import { today } from "./finance.js";
import { shiftDay, weekday } from "./planner.js";

export const developmentKind = "developmentEntry";
export const developmentPages = ["learning", "developmentExercise"];
export const developmentAreas = [
  "study",
  "exercise",
  "essay",
  "vocabulary",
  "lesson",
  "plan",
];
export const learningSections=records=>records.filter(r=>!r.deleted&&r.kind==='learningSection');
export const isLearningArea=(area,records)=>['study','plan'].includes(area)||learningSections(records).some(r=>'custom:'+r.id===area);
export function validateDevelopment(
  kind,
  data,
  currentDate = today(),
  records = null,
  id = null,
) {
  if(kind==='learningSection'){
    if(typeof data.name!=='string'||!data.name.trim()||data.name.length>50||(records&&learningSections(records).some(r=>r.id!==id&&r.data.name.trim()===data.name.trim())))throw Error('Enter a unique section name.');
    return;
  }
  if (kind !== developmentKind) return;
  if (
    !data ||
    !validIso(data.date) ||
    data.date < "2000-01-01" ||
    data.date > "2100-12-31" ||
    !(developmentAreas.includes(data.area)||records&&isLearningArea(data.area,records)) ||
    typeof data.title !== "string" ||
    !data.title.trim() ||
    data.title.length > 120 ||
    !Number.isInteger(data.minutes) ||
    data.minutes < 0 ||
    data.minutes > 1440 ||
    typeof data.notes !== "string" ||
    data.notes.length > 4000 ||
    typeof data.done !== "boolean"
  )
    throw Error("Enter a title, date and duration from 0 to 1440 minutes.");
  if (records && data.area === "lesson" && !data.resourceId)
    throw Error("Choose an existing lesson.");
  if (
    data.resourceId != null &&
    (data.area !== "lesson" ||
      !/^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(data.resourceId) ||
      (records &&
        !records.some(
          (r) =>
            !r.deleted &&
            r.kind === "languageLesson" &&
            r.id === data.resourceId,
        )))
  )
    throw Error("Choose an existing lesson.");
  if (data.done && data.date > currentDate)
    throw Error("Future activities cannot be completed yet.");
}
export function developmentEntries(records, area = null) {
  return records
    .filter(
      (r) =>
        !r.deleted &&
        r.kind === developmentKind &&
        r.data.area !== "exercise" &&
        (!area || r.data.area === area),
    )
    .map((r) => {
      const linked =
        r.data.area === "essay"
          ? records.find(
              (e) =>
                !e.deleted &&
                e.kind === "languageEssay" &&
                e.data.date === r.data.date,
            )?.data.reviewed
          : r.data.area === "vocabulary"
            ? records.find(
                (e) =>
                  !e.deleted &&
                  e.kind === "languageVocabulary" &&
                  e.data.date === r.data.date,
              )?.data.read
            : r.data.done;
      return {
        ...r,
        data: { ...r.data, done: r.data.date <= today() && !!linked },
      };
    })
    .sort(
      (a, b) =>
        a.data.date.localeCompare(b.data.date) || a.id.localeCompare(b.id),
    );
}
export function learningEntries(records, category = "all") {
  return developmentEntries(records).filter(r => isLearningArea(r.data.area,records) &&
    (category === "all" || r.data.area === category));
}

export function developmentWeek(date) {
  const start = shiftDay(date, -((weekday(date) + 1) % 7));
  return Array.from({ length: 7 }, (_, i) => shiftDay(start, i));
}
export function developmentMonth(date) {
  const { start, end } = monthBounds(monthOf(date));
  const cells = Array((weekday(start) + 1) % 7).fill(null);
  for (let day = start; day < end; day = shiftDay(day, 1)) cells.push(day);
  while (cells.length % 7) cells.push(null);
  return cells;
}
export function developmentProgress(entries) {
  const completed = entries.filter((r) => r.data.done);
  return {
    total: entries.length,
    done: completed.length,
    minutes: completed.reduce((n, r) => n + r.data.minutes, 0),
    days: new Set(completed.map((r) => r.data.date)).size,
  };
}
