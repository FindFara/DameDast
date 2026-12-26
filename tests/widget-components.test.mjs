import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { preciseStopwatchText } from "../src/DameDast.Web/wwwroot/platform/damedast/components/shared/chronometer.js";

const root = fileURLToPath(new URL("../", import.meta.url));
const web = "src/DameDast.Web/wwwroot/";
const providers = { damedast: "Workspace", dastpor: "DastPor", sarosamoon: "SarOSamoon", sarzaboon: "SarZaboon" };
const workspaceNames = {
  clock: "clock-weather", "tall-clock": "seconds-clock", calendar: "calendar-persian", "gregorian-calendar": "calendar-gregorian",
  "day-calendar": "calendar-day-persian", "gregorian-day-calendar": "calendar-day-gregorian",
};
function walk(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap(item => item.isDirectory() ? walk(resolve(directory, item.name)) : [resolve(directory, item.name)]);
}

test("each registered widget has an independently editable component entry point", () => {
  for (const [owner, module] of Object.entries(providers)) {
    const provider = readFileSync(resolve(root, `src/Modules/DameDast.Modules.${module}/Widgets/${module}Widgets.cs`), "utf8");
    const keys = [...provider.matchAll(/Define\("([^\"]+)"/g)].map(match => match[1]);
    assert.ok(keys.length > 0);
    for (const key of keys) {
      const path = owner === "damedast" && key === "translator"
        ? web + "platform/sarzaboon/components/translator.js"
        : web + `platform/${owner}/components/${owner === "damedast" ? workspaceNames[key] || key : key}.js`;
      assert.ok(existsSync(resolve(root, path)), `${owner}.${key}: ${path}`);
    }
    const entry = readFileSync(resolve(root, web + `platform/${owner}/widgets.js`), "utf8");
    assert.doesNotMatch(entry, /<(?:div|span|section|svg|time|strong|ul)\b/, owner + " adapter contains a template");
  }
});

test("component scripts and styles are included in the offline shell", () => {
  const shell = readFileSync(resolve(root, web + "sw.js"), "utf8");
  for (const owner of Object.keys(providers)) {
    for (const path of walk(resolve(root, web + `platform/${owner}/components`))) {
      if (!/\.(js|css)$/.test(path)) continue;
      const asset = "/" + path.slice(resolve(root, web).length + 1).replaceAll("\\", "/");
      assert.ok(shell.includes(JSON.stringify(asset)), "Uncached component: " + asset);
    }
  }
});

test("precise stopwatch formatting keeps hundredths and adds hours without losing elapsed time", () => {
  assert.equal(preciseStopwatchText(0), "00:00.00");
  assert.equal(preciseStopwatchText(1234), "00:01.23");
  assert.equal(preciseStopwatchText(61234), "01:01.23");
  assert.equal(preciseStopwatchText(3600123), "01:00:00.12");
  assert.equal(preciseStopwatchText(-100), "00:00.00");
});
