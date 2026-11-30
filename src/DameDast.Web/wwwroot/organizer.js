import { validIso, addSolarMonths, monthOf, dateInMonth } from "./calendar.js";
import { attentionReport } from "./productivity.js";
const dayMs = 86400000,
  minuteMs = 60000;
const fmt = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Tehran",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});
export function tehranParts(now = new Date(),timeZone="Asia/Tehran") {
  const p = Object.fromEntries(
    (timeZone==="Asia/Tehran"?fmt:new Intl.DateTimeFormat("en-CA",{timeZone,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"})).formatToParts(new Date(now)).map((x) => [x.type, x.value]),
  );
  return {
    date: `${p.year}-${p.month}-${p.day}`,
    time: `${p.hour}:${p.minute}`,
  };
}
export function tehranInstant(date, time, timeZone="Asia/Tehran") {
  const wanted=Date.parse(`${date}T${time}:00Z`);
  const offsets=[...new Set([-36,0,36].map(hours=>{
    const sample=wanted+hours*3600000,p=tehranParts(sample,timeZone);
    return sample-Date.parse(`${p.date}T${p.time}:00Z`);
  }))];
  for(let minute=0;minute<=180;minute++){
    const target=wanted+minute*minuteMs;
    const matches=offsets.map(offset=>target+offset).filter(instant=>{
      const p=tehranParts(instant,timeZone);return Date.parse(`${p.date}T${p.time}:00Z`)===target;
    });
    if(matches.length)return Math.max(...matches);
  }
  throw Error("Invalid reminder date, time or time zone.");
}
export function parseTimes(text) {
  const latin = String(text)
    .replace(/[۰-۹]/g, (c) => String(c.charCodeAt(0) - 1776))
    .replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 1632));
  const values = latin
    .split(/[,،\n]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => {
      const m = /^(\d{1,2}):(\d{2})$/.exec(s);
      if (!m || +m[1] > 23 || +m[2] > 59)
        throw Error("Enter times as HH:mm, separated by commas.");
      return m[1].padStart(2, "0") + ":" + m[2];
    });
  if (
    !values.length ||
    values.length > 12 ||
    new Set(values).size !== values.length
  )
    throw Error("Choose 1 to 12 unique reminder times.");
  return values.sort();
}
export function validateReminder(r) {
  if(r.timeZone){try{new Intl.DateTimeFormat("en",{timeZone:r.timeZone}).format();}catch{throw Error("Invalid reminder time zone.");}}
  const max = r.repeat === "monthly" ? 12 : r.repeat === "weekly" ? 52 : 365;
  if (
    !r.title?.trim() ||
    r.title.length > 80 ||
    String(r.body || "").length > 4000 ||
    !validIso(r.startDate) ||
    !["once", "daily", "weekly", "monthly"].includes(r.repeat) ||
    !Number.isInteger(r.interval) ||
    r.interval < 1 ||
    r.interval > max ||
    (r.endDate && (!validIso(r.endDate) || r.endDate < r.startDate)) ||
    (r.maxOccurrences !== null &&
      r.maxOccurrences !== undefined &&
      (!Number.isInteger(r.maxOccurrences) ||
        r.maxOccurrences < 1 ||
        r.maxOccurrences > 10000))
  )
    throw Error("Enter a valid reminder date, times and repeat schedule.");
  if (
    !Array.isArray(r.times) ||
    parseTimes(r.times.join(",")).join(",") !== [...r.times].sort().join(",")
  )
    throw Error("Choose 1 to 12 unique reminder times.");
}
function dateShift(date, days) {
  return new Date(Date.parse(date + "T12:00:00Z") + days * dayMs)
    .toISOString()
    .slice(0, 10);
}
function sequenceOn(r, date) {
  if (date < r.startDate || (r.endDate && date > r.endDate)) return null;
  const distance = Math.round(
    (Date.parse(date + "T12:00:00Z") - Date.parse(r.startDate + "T12:00:00Z")) /
      dayMs,
  );
  if (r.repeat === "once") return distance === 0 ? 0 : null;
  if (r.repeat === "monthly") {
    const a = monthOf(r.startDate).split("-").map(Number),
      b = monthOf(date).split("-").map(Number),
      months = (b[0] - a[0]) * 12 + b[1] - a[1];
    return months % r.interval === 0 &&
      addSolarMonths(r.startDate, months) === date
      ? months / r.interval
      : null;
  }
  const step = r.interval * (r.repeat === "weekly" ? 7 : 1);
  return distance % step === 0 ? distance / step : null;
}
export function occurrencesOn(r, date) {
  const seq = sequenceOn(r, date);
  if (seq === null) return [];
  return [...r.times]
    .sort()
    .flatMap((time, i) =>
      r.maxOccurrences != null && seq * r.times.length + i >= r.maxOccurrences
        ? []
        : [
            {
              occurrence: `${date}T${time}`,
              dueAt: new Date(tehranInstant(date, time,r.timeZone||"Asia/Tehran")).toISOString(),
            },
          ],
    );
}
export function reminderOccurrences(r, now = new Date(), days = 7) {
  if (r.completed) return [];
  const current = new Date(now).getTime(),
    today = tehranParts(current,r.timeZone||"Asia/Tehran").date,
    result = [];
  for (let i = Math.max(1, Math.min(7, days)) - 1; i >= 0; i--)
    for (const o of occurrencesOn(r, dateShift(today, -i)))
      if (Date.parse(o.dueAt) <= current) result.push(o);
  return result;
}
export function nextReminder(r, now = new Date()) {
  if (r.completed) return null;
  const current = new Date(now).getTime(),
    today = tehranParts(current,r.timeZone||"Asia/Tehran").date;
  for (let i = 0; i <= 366; i++) {
    const next = occurrencesOn(r, dateShift(today, i)).find(
      (o) => Date.parse(o.dueAt) > current,
    );
    if (next) return next;
  }
  return null;
}
export const notificationKey = (n) =>
  `${n.sourceId}|${n.occurrence}|${n.itemKey || ""}`;
export function organizerReport(records, now = new Date()) {
  const active = records.filter((r) => !r.deleted),
    today = tehranParts(now).date,
    reads = new Set(
      active
        .filter((r) => r.kind === "notificationRead")
        .map((r) => notificationKey(r.data)),
    ),
    notifications = [];
  const add = (r, occurrence, title, kind, url, dueAt, itemKey = null, details = {}) => {
    const n = { sourceId: r.id, occurrence, title, kind, url, dueAt, itemKey, ...details };
    n.read = reads.has(notificationKey(n));
    if (!notifications.some(existing => notificationKey(existing) === notificationKey(n))) notifications.push(n);
  };
  const due = (date, days = 3) => {
    const gap = Math.round(
      (Date.parse(date + "T12:00:00Z") - Date.parse(today + "T12:00:00Z")) /
        dayMs,
    );
    return gap <= days && gap >= -7;
  };
  for (const r of active) {
    const d = r.data;
    if (r.kind === "reminder") {
      for (const o of reminderOccurrences(d, now))
        add(r, o.occurrence, d.title, "reminder", "/#reminders", o.dueAt);
    } else if(r.kind==="note" && d.status!=="trashed" && d.reminder){
      for(const o of reminderOccurrences(d.reminder,now)) add(r,o.occurrence,d.title||d.reminder.title,"note",`/#note/${r.id}`,o.dueAt);
    } else if (r.kind === 'locked' && !d.released && d.releaseDate && d.releaseDate <= today) {
      add(r,d.releaseDate+'T00:00',d.name,'locked','/#assets',new Date(tehranInstant(d.releaseDate,'00:00')).toISOString());
    } else if (
      r.kind === "installment" &&
      !d.paid &&
      due(d.dueDate, d.reminderDays)
    )
      add(
        r,
        d.dueDate + "T00:00",
        d.title,
        "installment",
        "/#installments",
        new Date(tehranInstant(d.dueDate, "00:00")).toISOString(),
      );
    else if (r.kind === "externalSnapshot" && d.category === "installments") {
      for (const i of d.items)
        if (i.status === "unpaid" && i.dueDate && due(i.dueDate))
          add(
            r,
            i.dueDate + "T00:00",
            i.label,
            "installment",
            "/#connected",
            new Date(tehranInstant(i.dueDate, "00:00")).toISOString(),
            i.key,
          );
    } else if (
      r.kind === "goal" &&
      d.saved < d.target &&
      d.deadline &&
      d.deadline <= today &&
      due(d.deadline, 0)
    )
      add(
        r,
        d.deadline + "T00:00",
        d.name,
        "goal",
        "/#goals",
        new Date(tehranInstant(d.deadline, "00:00")).toISOString(),
      );
  }
  // Checks share the same occurrence identities and read receipts as reminders.
  const checks = attentionReport(active, now);
  for (const increase of checks.increases) {
    const source = active.filter(r => r.kind === "transaction" && r.data.type === "expense" &&
      r.data.category === increase.category && monthOf(r.data.date) === checks.month && r.data.date <= today)
      .sort((a, b) => a.id.localeCompare(b.id))[0];
    if (!source) continue;
    const date = dateInMonth(checks.month, 1);
    add(source, date + "T00:00", increase.category, "check", "/#budgets",
      new Date(tehranInstant(date, "00:00")).toISOString(), "check:spending", {
        checkType: "spending", category: increase.category, increase: increase.increase,
        month: checks.month, budgetId: increase.budget?.id,
      });
  }
  for (const task of checks.overdue) {
    const url = task.source === "noteTask" ? `/#note/${task.record.id}` :
      task.source === "developmentEntry" ? (task.record.data.area === "exercise" ? "/#developmentExercise" : "/#learning") : "/#tasks";
    add(task.record, task.date + "T00:00", task.title, "task", url,
      new Date(tehranInstant(task.date, "00:00")).toISOString(), `check:task:${task.id}`, {
        checkType: "task", date: task.date, taskId: task.id,
      });
  }
  for (const payment of checks.payments) {
    add(payment, payment.dueDate + "T00:00", payment.data.title, "installment",
      payment.kind === "monthlyExpense" ? "/#monthlyExpenses" : "/#installments",
      new Date(tehranInstant(payment.dueDate, "00:00")).toISOString());
  }
  const pinned = active.filter(
      (r) => ["note", "goal", "reminder"].includes(r.kind) && r.data.pinned && !["archived","trashed"].includes(r.data.status),
    ),
    tasks = active
      .filter((r) => r.kind === "note" && r.data.status!=="trashed")
      .flatMap((r) =>
        (r.data.checklist || []).map((item) => ({ note: r, item })),
      );
  notifications.sort(
    (a, b) =>
      Date.parse(b.dueAt) - Date.parse(a.dueAt) ||
      notificationKey(a).localeCompare(notificationKey(b)),
  );
  return {
    pinned,
    tasks,
    openTasks: tasks.filter((x) => !x.item.done).length,
    notifications,
    unread: notifications.filter((n) => !n.read).length,
  };
}
