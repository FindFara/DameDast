import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { workspaceClockTypes, workspaceClockGroup, clockCatalogKey, workspaceClockParts, workspaceClockMarkup, refreshWorkspaceClocks } from "../src/DameDast.Web/wwwroot/platform/damedast/clocks.js";

const instant = new Date("2026-12-26T04:00:30Z");

test("the widget catalog groups clock styles under Clock without changing stored variant keys", () => {
  const keys = ["damedast.calendar", "damedast.analog-clock", "damedast.digital-clock", "damedast.tall-clock", "damedast.flip-clock", "damedast.dot-clock", "damedast.timer"];
  assert.deepEqual(keys.filter(key => clockCatalogKey(key) === key), ["damedast.calendar", "damedast.digital-clock", "damedast.timer"]);
  assert.equal(workspaceClockGroup.length, 5);
  for (const key of workspaceClockGroup) assert.equal(clockCatalogKey(key), "damedast.digital-clock");
  assert.equal(clockCatalogKey("damedast.calendar"), "damedast.calendar");
  assert.ok(workspaceClockMarkup("analog-clock", instant).includes('data-workspace-clock="analog-clock"'));
  assert.ok(workspaceClockMarkup("flip-clock", instant).includes('data-workspace-clock="flip-clock"'));
});

const root = clocks => ({ querySelectorAll: () => clocks });
function clock(type, nodes) {
  return { dataset: { workspaceClock: type }, querySelector: selector => nodes[selector] || null, closest: () => null };
}

test("clock hands use Tehran time with proportional hours and minutes", () => {
  const parts = workspaceClockParts(instant);
  assert.deepEqual([parts.hour, parts.minute, parts.second], [7, 30, 30]);
  assert.equal(parts.hoursAngle, 225.25);
  assert.equal(parts.minutesAngle, 183);
  assert.equal(parts.secondsAngle, 180);
  const midnight = workspaceClockParts(new Date("2026-12-25T20:30:00Z"));
  assert.deepEqual([midnight.hour, midnight.minute, midnight.second], [0, 0, 0]);
});

test("five independent clock styles render immediately and remain registered without the retired weather clock", () => {
  const provider = readFileSync(new URL("../src/Modules/DameDast.Modules.Workspace/Widgets/WorkspaceWidgets.cs", import.meta.url), "utf8");
  const grid = readFileSync(new URL("../src/DameDast.Web/wwwroot/platform/shared/workspace.js", import.meta.url), "utf8");
  for (const type of workspaceClockTypes) {
    const markup = workspaceClockMarkup(type, instant);
    assert.ok(markup.includes(`data-workspace-clock="${type}"`));
    assert.ok(markup.includes("07:30"));
    assert.ok(provider.includes(`Define("${type}",`));
    assert.ok(workspaceClockGroup.includes(`damedast.${type}`));
  }
  assert.ok(grid.includes("const frameless=clock ||"));
  assert.ok(!provider.includes('Define("clock",'));
  assert.ok(provider.includes('Defaults("clock",'));
  assert.ok(workspaceClockMarkup("tall-clock", instant).includes("07:30:30"));
  assert.ok(workspaceClockMarkup("flip-clock", instant, "fa-IR").includes('data-flip-value="۰۷"'));
  assert.ok(workspaceClockMarkup("flip-clock", instant, "en-US").includes('data-flip-value="07"'));
  assert.equal(workspaceClockMarkup("unknown", instant), "");
});

test("one refresh updates every visible clock from the supplied wall time", () => {
  const time = { textContent: "", dateTime: "" }, digits = { textContent: "" };
  const hands = Object.fromEntries(["hours", "minutes", "seconds"].map(part => [part, { setAttribute(name, value) { this[name] = value; } }]));
  const analog = clock("analog-clock", Object.fromEntries(Object.entries(hands).map(([part, hand]) => [`[data-clock-hand="${part}"]`, hand])));
  const digital = clock("digital-clock", { "[data-workspace-clock-time]": time });
  const tall = clock("tall-clock", { "[data-clock-digits]": digits });
  refreshWorkspaceClocks(root([analog, digital, tall]), instant);
  assert.equal(time.textContent, "07:30");
  assert.equal(time.dateTime, instant.toISOString());
  assert.equal(digits.textContent, "07:30:30");
  assert.equal(hands.hours.transform, "rotate(225.25 100 100)");
  assert.equal(hands.minutes.transform, "rotate(183 100 100)");
  assert.equal(hands.seconds.transform, "rotate(180 100 100)");
  refreshWorkspaceClocks(root([tall]), new Date("2026-12-26T04:02:45Z"));
  assert.equal(digits.textContent, "07:32:45");
});

function flipFixture() {
  const digit = { textContent: "۲۹" };
  let animations = 0;
  const leaf = { hidden: true, textContent: "", animate() { animations++; return { finished: Promise.resolve() }; } };
  const unit = { dataset: { flipValue: "۲۹" }, querySelector: selector => selector === "[data-flip-digit]" ? digit : leaf };
  const node = clock("flip-clock", { '[data-flip-part="minutes"]': unit });
  return { node, digit, leaf, count: () => animations };
}

test("digital styles share typography while the seconds clock keeps its seconds", () => {
  const simple = workspaceClockMarkup("digital-clock", instant);
  const seconds = workspaceClockMarkup("tall-clock", instant);
  assert.ok(simple.includes('class="workspace-clock-simple-reading"'));
  assert.ok(seconds.includes('class="workspace-clock-simple-reading workspace-clock-seconds-reading"'));
  assert.ok(seconds.includes("07:30:30"));
  assert.ok(!seconds.includes("<svg"));
  const styles = url => readFileSync(url, "utf8").replace(/@import url\("([^"]+)"\);/g, (_, file) => styles(new URL(file, url)));
  const css = styles(new URL("../src/DameDast.Web/wwwroot/platform/damedast/clocks.css", import.meta.url));
  assert.ok(css.includes("color: #000; font-family: Arial, sans-serif; font-weight: 700;"));
  assert.ok(css.includes('.workspace-dot-face { color: #fff; }'));
});

test("dot clock draws active dots without a background and refreshes on minute changes", () => {
  const markup = workspaceClockMarkup("dot-clock", instant);
  assert.ok(markup.includes("data-clock-dots"));
  assert.ok((markup.match(/<circle /g) || []).length > 40);
  assert.doesNotMatch(markup, /<rect|background:/);
  let writes = 0, content = "";
  const dots = { dataset: { dotReading: "00:00" }, get innerHTML() { return content; }, set innerHTML(value) { content = value; writes++; } };
  const node = clock("dot-clock", { "[data-clock-dots]": dots });
  refreshWorkspaceClocks(root([node]), instant);
  assert.equal(dots.dataset.dotReading, "07:30");
  assert.ok(content.includes("<circle"));
  assert.equal(writes, 1);
  refreshWorkspaceClocks(root([node]), new Date("2026-12-26T04:00:45Z"));
  assert.equal(writes, 1);
  refreshWorkspaceClocks(root([node]), new Date("2026-12-26T04:01:00Z"));
  assert.equal(dots.dataset.dotReading, "07:31");
  assert.equal(writes, 2);
});

test("flip animation runs only when a tile changes and cleans up its old face", async () => {
  const fixture = flipFixture();
  refreshWorkspaceClocks(root([fixture.node]), instant);
  assert.equal(fixture.digit.textContent, "۳۰");
  assert.equal(fixture.leaf.textContent, "۲۹");
  assert.equal(fixture.count(), 1);
  await Promise.resolve();
  assert.equal(fixture.leaf.hidden, true);
  refreshWorkspaceClocks(root([fixture.node]), instant);
  assert.equal(fixture.count(), 1);
});

test("reduced motion updates the flip digits without animation", () => {
  const previous = globalThis.matchMedia;
  try {
    globalThis.matchMedia = () => ({ matches: true });
    const fixture = flipFixture();
    refreshWorkspaceClocks(root([fixture.node]), instant);
    assert.equal(fixture.digit.textContent, "۳۰");
    assert.equal(fixture.count(), 0);
    assert.equal(fixture.leaf.hidden, true);
  } finally {
    if (previous === undefined) delete globalThis.matchMedia;
    else globalThis.matchMedia = previous;
  }
});

test("dot-matrix points stay separated and retain the dim inactive grid", () => {
  const markup = workspaceClockMarkup("dot-clock", instant);
  const inactive = markup.match(/<g class="workspace-dot-inactive">([\s\S]*?)<\/g>/)[1];
  assert.equal((inactive.match(/<circle /g) || []).length, 189);
  const active = markup.match(/<g class="workspace-dot-active"[^>]*>([\s\S]*?)<\/g>/)[1];
  for (const radius of active.matchAll(/r="([.\d]+)"/g)) assert.ok(Number(radius[1]) > .3 && Number(radius[1]) < .5);
  const css = readFileSync(new URL("../src/DameDast.Web/wwwroot/platform/damedast/components/dot-clock.css", import.meta.url), "utf8");
  assert.match(css, /\.workspace-dot-face circle\s*\{[^}]*stroke:\s*none;[^}]*stroke-width:\s*0;/);
  assert.match(css, /\.workspace-dot-inactive\s*\{\s*opacity:\s*\.14;/);
});



