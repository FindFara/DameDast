import { preferences } from "../../preferences.js";
import { dateControl, jalaliParts, solarText } from "../../calendar.js";
import { escapeHtml as esc } from "../../finance.js";
import { locale, localizedNumber, t } from "../../i18n.js";
import { bilingual } from "../shared/text.js";
import { action, empty, link } from "../shared/widgets.js";

const types = {
  Boolean: ["Done or not done", "انجام شد یا نشد"], Numeric: ["Number", "عدد"],
  Duration: ["Duration (minutes)", "مدت (دقیقه)"], Time: ["Time", "ساعت"],
  Text: ["Text", "متن"], Rating: ["Rating from 1 to 5", "امتیاز از ۱ تا ۵"]
};
const frequencies = {
  Daily: ["Daily", "هر روز"], Weekly: ["Weekly on the start weekday", "هفتگی در روز شروع"],
  SelectedWeekdays: ["Selected weekdays", "روزهای انتخابی"], EveryNDays: ["Every N days", "هر چند روز"],
  CustomGoal: ["Weekly completion goal", "هدف تعداد ثبت در هفته"]
};
const status = {
  completed: ["Complete", "تکمیل‌شده"], incomplete: ["Below target", "کمتر از هدف"],
  missed: ["Not done", "انجام‌نشده"], skipped: ["Skipped", "ردشده"],
  unlogged: ["Unlogged", "ثبت‌نشده"], unscheduled: ["Unscheduled", "خارج از برنامه"]
};
const weekdays = [["Sun", "یکشنبه"], ["Mon", "دوشنبه"], ["Tue", "سه‌شنبه"], ["Wed", "چهارشنبه"], ["Thu", "پنجشنبه"], ["Fri", "جمعه"], ["Sat", "شنبه"]];
const templates = [
  ["Exercise", "ورزش", "Boolean", 1, "🏃"],
  ["Drink water", "نوشیدن آب", "Numeric", 8, "💧", "لیوان"],
  ["Read", "مطالعه", "Duration", 30, "📚"],
  ["Bedtime", "ساعت خواب", "Time", null, "🌙"],
  ["Journal", "یادداشت روزانه", "Text", null, "✎"],
  ["Mood", "حال امروز", "Rating", 4, "☺"]
];
const dayNumber = day => Math.round(Date.parse(day + "T00:00:00Z") / 86400000);
const shift = (date, offset) => new Date((dayNumber(date) + offset) * 86400000).toISOString().slice(0, 10);

function scheduled(s, date) {
  if (date < s.startDate || s.endDate && date > s.endDate) return false;
  const weekday = new Date(date + "T00:00:00Z").getUTCDay();
  if (s.frequency === "Weekly") return weekday === new Date(s.startDate + "T00:00:00Z").getUTCDay();
  if (s.frequency === "EveryNDays") return (dayNumber(date) - dayNumber(s.startDate)) % s.interval === 0;
  if (s.frequency === "SelectedWeekdays" || s.frequency === "CustomGoal" && s.weekdays.length) return s.weekdays.includes(weekday);
  return true;
}

const dateInput = (label, name, value, required = false) => preferences().calendar === "gregory"
  ? `<label class="field">${label}<input type="date" name="${name}" value="${esc(value)}" min="2000-01-01" max="2100-12-31" ${required ? "required" : ""}></label>`
  : dateControl(label, name, value, required);
const formatDate = date => preferences().calendar === "gregory"
  ? new Intl.DateTimeFormat(locale(), { calendar: "gregory", dateStyle: "medium", timeZone: "UTC" }).format(new Date(date + "T12:00:00Z"))
  : solarText(date, true);

function localProgress(routine, date, calendar) {
  const { settings: s, logs } = routine;
  const now = new Intl.DateTimeFormat("sv-SE", { timeZone: s.timeZone, dateStyle: "short" }).format(new Date());
  const selected = date || now;
  const state = date => logs[date] || { date, status: scheduled(s, date) ? "unlogged" : "unscheduled", target: s.targetValue };
  let currentStreak = 0, longestStreak = 0;
  for (let cursor = s.startDate; cursor <= now; cursor = shift(cursor, 1)) {
    const { status } = state(cursor);
    if (status === "unscheduled" || status === "skipped" || cursor === now && status === "unlogged") continue;
    currentStreak = status === "completed" ? currentStreak + 1 : 0;
    longestStreak = Math.max(longestStreak, currentStreak);
  }
  const period = (start, cap) => {
    let count = 0, completed = 0;
    for (let cursor = start; cursor <= selected && cursor <= now; cursor = shift(cursor, 1)) {
      const { status } = state(cursor);
      if (status === "unscheduled" || status === "skipped") continue;
      count++;
      if (status === "completed") completed++;
    }
    const scheduled = cap ? Math.min(cap, count) : count;
    return { scheduled, completed, completionRate: scheduled ? Math.min(1, completed / scheduled) : 0 };
  };
  const entry = state(selected);
  return { ...routine, today: now, selected: entry, currentStreak, longestStreak,
    todayProgress: entry.status === "completed" ? 1 : entry.target > 0 ? Math.min(1, (entry.value || 0) / entry.target) : 0,
    week: period(shift(selected, -((new Date(selected + "T00:00:00Z").getUTCDay() + 1) % 7)), s.frequency === "CustomGoal" ? s.weeklyTarget : null),
    month: period(calendar === "persian" ? shift(selected, 1 - jalaliParts(selected).day) : selected.slice(0, 8) + "01"),
    days: Array.from({ length: 35 }, (_, i) => state(shift(selected, i - 34)))
  };
}

export class Routines {
  constructor(platform) {
    this.platform = platform;
    this.callbacks = platform.callbacks;
    this.items = [];
    this.view = "day";
    this.archived = false;
  }

  get storageKey() { return `damedast:routines:${this.platform.scope}`; }
  get path() { return "/sarosamoon/routines"; }
  get day() { return this.date || new Intl.DateTimeFormat("sv-SE", { dateStyle: "short" }).format(new Date()); }

  async load(force = false) {
    const calendar = preferences().calendar;
    const key = `${this.storageKey}:${this.date || ""}:${this.archived}:${calendar}`;
    if (this.loading === key || !force && this.loaded === key) return;
    this.items = [];
    this.loading = key;
    this.failed = false;
    await Promise.resolve();
    try {
      const items = this.platform.authenticated
        ? await this.platform.request(`${this.path}?archived=${this.archived}&calendar=${calendar}${this.date ? `&date=${encodeURIComponent(this.date)}` : ""}`)
        : this.local().filter(row => row.isArchived === this.archived).map(row => localProgress(row, this.date, calendar));
      if (this.loading !== key) return;
      this.items = items;
    } catch (error) {
      if (this.loading === key) this.failed = true;
    } finally {
      if (this.loading === key) {
        this.loading = null;
        this.loaded = key;
        this.callbacks.render();
      }
    }
  }

  local() {
    try { return JSON.parse(localStorage.getItem(this.storageKey)) || []; } catch { return []; }
  }

  async mutate(method, suffix, data, localChange) {
    if (this.platform.authenticated) await this.platform.request(this.path + suffix, method, data);
    else {
      const local = this.local();
      localChange(local);
      localStorage.setItem(this.storageKey, JSON.stringify(local));
    }
    await this.load(true);
  }

  page(root) {
    void this.load();
    root.innerHTML = `<section class="routine-feature"><div class="page-heading"><h2>${bilingual("RoozBeRooz", "روزبه‌روز")}</h2>
      <div class="workspace-toolbar">${action(bilingual("New routine", "روتین جدید"), "routine-new")}${action(bilingual("Templates", "قالب‌ها"), "routine-templates")}
        ${action(this.archived ? bilingual("Active routines", "روتین‌های فعال") : bilingual("Archive", "بایگانی"), "routine-archive-list")}
        ${link(bilingual("Existing habits", "عادت‌های قبلی"), "habits")}</div></div>
      <div class="routine-filters"><form data-routine-date>${dateInput(bilingual("Viewing date", "تاریخ نمایش"), "date", this.day, true)}
        <button class="platform-button">${bilingual("View", "نمایش")}</button></form>
        <div class="workspace-toolbar" role="group" aria-label="${bilingual("Time range", "بازهٔ زمانی")}">
          ${[["day", "Daily", "روزانه"], ["week", "Weekly", "هفتگی"], ["history", "History", "تاریخچه"]].map(([value, en, fa]) =>
            `<button class="platform-button" aria-pressed="${this.view === value}" data-product-action="routine-view:${value}">${bilingual(en, fa)}</button>`).join("")}</div></div>
      ${this.loading ? `<section class="platform-card platform-empty" aria-busy="true">${bilingual("Loading routines…", "در حال دریافت روتین‌ها…")}</section>` : ""}
      ${this.failed ? `<section class="platform-card platform-empty">${action(bilingual("Try again", "تلاش دوباره"), "routine-retry")}</section>` : ""}
      ${!this.loading && !this.failed && !this.items.length ? `<section class="platform-card platform-empty">${bilingual("No routines in this view.", "در این نما روتینی وجود ندارد.")}</section>` : ""}
      <div class="routine-cards">${this.items.map(routine => this.card(routine)).join("")}</div></section>`;
    root.querySelector("[data-routine-date]").onsubmit = event => {
      event.preventDefault();
      this.date = new FormData(event.currentTarget).get("date");
      void this.load();
      this.callbacks.render();
    };
  }

  card(item) {
    const { settings: s, selected: day, week, month } = item;
    const value = day.value ?? day.time ?? day.text;
    const period = this.view === "week" ? week : month;
    const edit = action(t("Edit"), `routine-edit:${item.id}`);
    const archive = action(item.isArchived ? bilingual("Restore", "بازیابی") : bilingual("Archive", "بایگانی"), `routine-archive:${item.id}`);
    const log = !item.isArchived && day.date <= item.today && day.status !== "unscheduled"
      ? action(bilingual("Check in", "ثبت فعالیت"), `routine-log:${item.id}`) : "";
    const history = item.days.slice(this.view === "week" ? -7 : 0);
    const peak = Math.max(1, ...history.map(entry => entry.value ?? 0));
    const trend = this.view === "history" && history.some(entry => entry.value !== null && entry.value !== undefined) ?
      `<div class="routine-trend" role="img" aria-label="${bilingual("Recorded values over time", "روند مقادیر ثبت‌شده")}">${history.map(entry =>
        `<i style="--routine-height:${Math.round((entry.value || 0) * 100 / peak)}%" title="${formatDate(entry.date)} · ${entry.value ?? "—"}"></i>`).join("")}</div>` : "";
    return `<article class="platform-card routine-card" style="--routine-color:${esc(s.color || "var(--accent)")}">
        <header><span aria-hidden="true">${esc(s.icon || "✓")}</span><div><h3 dir="auto">${esc(s.title)}</h3>
          ${s.category ? `<small dir="auto">${esc(s.category)}</small>` : ""}</div></header>
        ${s.description ? `<p dir="auto">${esc(s.description)}</p>` : ""}
        <div class="routine-value"><strong>${bilingual(...status[day.status])}</strong>
          <span dir="auto">${value == null ? "" : esc(value)}${day.target != null ? ` / ${localizedNumber(day.target)} ${esc(s.unit || "")}` : ""}</span></div>
        <progress value="${item.todayProgress}" max="1" aria-label="${bilingual("Daily progress", "پیشرفت روزانه")}"></progress>
        <p>${bilingual("Streak", "استمرار")} ${localizedNumber(item.currentStreak)} · ${bilingual("Best", "رکورد")} ${localizedNumber(item.longestStreak)}</p>
        ${this.view === "day" ? "" : `<p>${localizedNumber(period.completed)} / ${localizedNumber(period.scheduled)} · ${localizedNumber(Math.round(period.completionRate * 100))}%</p>
          <div class="routine-heatmap" aria-label="${bilingual("Calendar heatmap", "نقشهٔ تقویم")}">${history.map(entry =>
            `<span data-state="${entry.status}" title="${formatDate(entry.date)} · ${bilingual(...status[entry.status])}" aria-label="${formatDate(entry.date)} · ${bilingual(...status[entry.status])}"></span>`).join("")}</div>
          ${trend}
          ${this.view !== "history" ? "" : `<ol class="routine-history">${history.filter(entry => entry.status !== "unscheduled" && entry.status !== "unlogged").reverse().map(entry =>
            `<li><time datetime="${entry.date}">${formatDate(entry.date)}</time><span>${esc(entry.value ?? entry.time ?? entry.text ?? bilingual(...status[entry.status]))}</span></li>`).join("")}</ol>`}`}
        <div class="workspace-toolbar">${log}${edit}${archive}</div></article>`;
  }

  widget(key) {
    if (this.archived || this.date) { this.archived = false; this.date = null; }
    void this.load();
    if (this.loading) return `<p aria-busy="true">${bilingual("Loading…", "در حال بارگیری…")}</p>`;
    if (this.failed) return action(bilingual("Try again", "تلاش دوباره"), "routine-retry");
    if (!this.items.length) return empty() + link(bilingual("RoozBeRooz", "روزبه‌روز"), "routines");
    return `<ul class="widget-list">${this.items.slice(0, 3).map(item => {
      const name = `<span dir="auto">${esc(item.settings.title)}</span>`;
      if (key === "routines.progress") return `<li>${name}<progress max="1" value="${item.week.completionRate}" aria-label="${esc(item.settings.title)}"></progress></li>`;
      if (key === "routines.streak") return `<li>${name}<strong>${localizedNumber(item.currentStreak)}</strong></li>`;
      return `<li>${name}${item.selected.status === "unscheduled" || item.selected.date > item.today ? "" : action(bilingual("Check in", "ثبت"), `routine-log:${item.id}`)}</li>`;
    }).join("")}</ul>${link(bilingual("RoozBeRooz", "روزبه‌روز"), "routines")}`;
  }

  handle(command) {
    const [name, id] = command.split(":");
    const item = this.items.find(row => row.id === id);
    if (name === "routine-new") this.editor(null);
    if (name === "routine-edit" && item) this.editor(item);
    if (name === "routine-templates") this.selectTemplate();
    if (name === "routine-log" && item) this.checkIn(item);
    if (name === "routine-view") { this.view = id; this.callbacks.render(); }
    if (name === "routine-retry") void this.load(true);
    if (name === "routine-archive-list") { this.archived = !this.archived; void this.load(); this.callbacks.render(); }
    if (name === "routine-archive" && item) void this.mutate("PUT", `/${id}/archive`, { archived: !item.isArchived },
      rows => { rows.find(row => row.id === id).isArchived = !item.isArchived; }).catch(this.callbacks.error);
  }

  selectTemplate() {
    const dialog = this.platform.grid.dialog(bilingual("Routine templates", "قالب‌های روتین"),
      `<div class="widget-library">${templates.map(([en, fa,,, icon], index) =>
        `<button class="platform-button" data-template="${index}">${icon} ${bilingual(en, fa)}</button>`).join("")}</div>`);
    dialog.onclick = event => {
      const button = event.target.closest("[data-template]");
      if (!button) return;
      const [en, fa, trackingType, targetValue, icon, unit] = templates[button.dataset.template];
      dialog.close();
      this.editor(null, { title: bilingual(en, fa), trackingType, targetValue, icon, unit: unit && bilingual("glasses", unit) });
    };
  }

  editor(existing, preset = {}) {
    const s = existing?.settings || { startDate: this.day, trackingType: "Boolean", frequency: "Daily",
      interval: 2, weeklyTarget: 3, weekdays: [], color: "#367BDC", timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Tehran", ...preset };
    const input = (key, en, fa, attributes = "") =>
      `<label>${bilingual(en, fa)}<input name="${key}" value="${esc(s[key] ?? "")}" ${attributes}></label>`;
    const select = (name, label, options) => `<label>${label}<select name="${name}">${Object.entries(options).map(([value, labels]) =>
      `<option value="${value}" ${s[name] === value ? "selected" : ""}>${bilingual(...labels)}</option>`).join("")}</select></label>`;
    const dialog = this.platform.grid.dialog(existing ? t("Edit") : bilingual("New routine", "روتین جدید"),
      `<form class="workspace-settings" data-routine-editor>
        ${input("title", "Title", "نام", 'required maxlength="120"')}
        <label>${bilingual("Description", "توضیحات")}<textarea name="description" maxlength="2000">${esc(s.description || "")}</textarea></label>
        <div class="workspace-settings-grid">${input("icon", "Icon", "آیکون", 'maxlength="16"')}${input("color", "Color", "رنگ", 'type="color"')}
          ${input("category", "Category", "دسته", 'maxlength="80"')}${input("unit", "Unit", "واحد", 'maxlength="24"')}
          ${select("trackingType", bilingual("Tracking type", "نوع ثبت"), types)}
          ${input("targetValue", "Target", "هدف", 'type="number" min="0.000001" max="1000000" step="any"')}
          ${select("frequency", bilingual("Schedule", "زمان‌بندی"), frequencies)}
          ${input("interval", "Days between check-ins", "فاصلهٔ روزها", 'type="number" min="1" max="365"')}
          ${input("weeklyTarget", "Weekly target", "هدف هفتگی", 'type="number" min="1" max="7"')}
          ${input("reminder", "Reminder time", "زمان یادآوری", 'type="time"')}
          ${input("timeZone", "Time zone", "منطقهٔ زمانی", 'dir="ltr" required')}
        </div>
        <fieldset><legend>${bilingual("Scheduled weekdays", "روزهای برنامه‌ریزی‌شده")}</legend>
          <div class="routine-weekdays">${[6, 0, 1, 2, 3, 4, 5].map(day =>
            `<label><input type="checkbox" name="weekday" value="${day}" ${s.weekdays?.includes(day) ? "checked" : ""}> ${bilingual(...weekdays[day])}</label>`).join("")}</div></fieldset>
        ${dateInput(bilingual("Start date", "تاریخ شروع"), "startDate", s.startDate, true)}
        ${dateInput(bilingual("End date", "تاریخ پایان"), "endDate", s.endDate || "")}
        <p class="form-error" role="alert"></p><button class="platform-button platform-action">${t("Save")}</button>
      </form>`);
    const form = dialog.querySelector("[data-routine-editor]");
    form.onsubmit = async event => {
      event.preventDefault();
      const f = new FormData(form);
      const settings = Object.fromEntries(f);
      settings.title = settings.title.trim();
      settings.weekdays = f.getAll("weekday").map(Number);
      delete settings.weekday;
      for (const key of ["targetValue", "interval", "weeklyTarget"]) settings[key] = settings[key] ? Number(settings[key]) : null;
      for (const key of ["endDate", "reminder", "description", "unit", "category", "icon"]) settings[key] ||= null;
      if (settings.reminder?.length === 5) settings.reminder += ":00";
      await this.submit(dialog, form, () => this.mutate(existing ? "PUT" : "POST", existing ? `/${existing.id}` : "", settings,
        rows => {
          try { new Intl.DateTimeFormat("en", { timeZone: settings.timeZone }); }
          catch { throw new Error(bilingual("Select a valid time zone.", "منطقهٔ زمانی معتبر انتخاب کنید.")); }
          if (settings.endDate && settings.endDate < settings.startDate ||
            settings.frequency === "SelectedWeekdays" && !settings.weekdays.length ||
            settings.frequency === "EveryNDays" && !settings.interval ||
            settings.frequency === "CustomGoal" && (!settings.weeklyTarget || settings.weekdays.length && settings.weeklyTarget > settings.weekdays.length) ||
            ["Numeric", "Duration", "Rating"].includes(settings.trackingType) && !(settings.targetValue > 0) ||
            settings.trackingType === "Rating" && (!Number.isInteger(settings.targetValue) || settings.targetValue > 5))
            throw new Error(bilingual("Check the routine schedule and target.", "هدف و برنامهٔ روتین را بررسی کنید."));
          if (existing) {
            const row = rows.find(row => row.id === existing.id);
            if (Object.keys(row.logs).length && (row.settings.trackingType !== settings.trackingType || row.settings.startDate !== settings.startDate))
              throw new Error(bilingual("Tracking type and start date are fixed after check-in.", "نوع ثبت و تاریخ شروع پس از اولین ثبت ثابت‌اند."));
            row.settings = settings;
          } else rows.push({ id: crypto.randomUUID(), settings, isArchived: false, logs: {} });
        }));
    };
  }

  checkIn(item) {
    const type = item.settings.trackingType;
    const day = item.selected;
    const field = type === "Text" ? `<textarea name="text" maxlength="2000">${esc(day.text || "")}</textarea>`
      : type === "Time" ? `<input name="time" type="time" value="${esc(day.time?.slice(0, 5) || "")}">`
      : type === "Boolean" ? "" : `<input type="number" name="value" min="${type === "Rating" ? 1 : 0}" max="${type === "Rating" ? 5 : 1000000}" step="${type === "Rating" ? 1 : "any"}" value="${day.value ?? ""}">`;
    const dialog = this.platform.grid.dialog(esc(item.settings.title), `<form class="workspace-settings"><p>${formatDate(day.date)}</p>
      ${field ? `<label>${bilingual("Recorded value", "مقدار ثبت‌شده")}${field}</label>` : ""}
      <p class="form-error" role="alert"></p><div class="workspace-toolbar">
        <button class="platform-button platform-action" name="state" value="Recorded">${type === "Boolean" ? bilingual("Done", "انجام شد") : t("Save")}</button>
        <button class="platform-button" name="state" value="Missed">${bilingual("Not done", "انجام نشد")}</button>
        <button class="platform-button" name="state" value="Skipped">${bilingual("Skip", "رد کردن")}</button></div></form>`);
    const form = dialog.querySelector(".workspace-settings");
    form.onsubmit = event => {
      event.preventDefault();
      const data = new FormData(form);
      const state = event.submitter?.value || "Recorded";
      const value = type === "Boolean" ? 1 : data.get("value") !== null && data.get("value") !== "" ? Number(data.get("value")) : null;
      const time = data.get("time");
      const payload = { state, value, time: time?.length === 5 ? time + ":00" : time || null, text: data.get("text") || null };
      void this.submit(dialog, form, () => this.mutate("PUT", `/${item.id}/logs/${day.date}`, payload, rows => {
        const row = rows.find(row => row.id === item.id);
        const recorded = state === "Recorded";
        if (recorded && value === null && !payload.time && !payload.text?.trim())
          throw new Error(bilingual("Enter a value.", "مقداری وارد کنید."));
        const target = type === "Boolean" ? 1 : row.settings.targetValue;
        const complete = recorded && (["Time", "Text"].includes(type) || value >= target);
        row.logs[day.date] = { date: day.date, status: recorded ? complete ? "completed" : "incomplete" : state.toLowerCase(),
          value: recorded ? value : null, time: recorded ? payload.time : null, text: recorded ? payload.text : null, target };
      }));
    };
  }

  async submit(dialog, form, request) {
    const buttons = [...form.querySelectorAll("button[type=submit],button:not([type])")];
    buttons.forEach(button => { button.disabled = true; });
    try { await request(); dialog.close(); }
    catch (error) { form.querySelector(".form-error").textContent = error.message; }
    finally { buttons.forEach(button => { button.disabled = false; }); }
  }
}
