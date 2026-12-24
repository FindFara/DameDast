import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { parseHTML } from 'linkedom';
import { themeOptions, isTheme, resolveTheme } from '../src/DameDast.Web/wwwroot/themes.js';
import { setTheme, getTheme, effectiveTheme, applyPreferences } from '../src/DameDast.Web/wwwroot/i18n.js';
import { themePicker } from '../src/DameDast.Web/wwwroot/settings-ui.js';
const bootstrap = fs.readFileSync(new URL('../src/DameDast.Web/wwwroot/appearance.js', import.meta.url), 'utf8');
const unsupported = ['system', 'light', 'dark', 'retired-palette', 'unknown', '', null];
function firstPaint(saved, blocked = false) {
  const values = new Map([['damdast-theme', saved], ['financial-records', 'keep'], ['damdast-language', 'en']]);
  const localStorage = { getItem(key) { if (blocked) throw Error('blocked'); return values.get(key); }, setItem(key, value) { if (blocked) throw Error('blocked'); values.set(key, value); } };
  const root = { dataset: {}, style: {} };
  vm.runInNewContext(bootstrap, { URLSearchParams, location: { search: '' }, localStorage, document: { documentElement: root } });
  return { values, localStorage, root };
}

test('exactly two themes; unsupported preferences normalize before first paint without touching other data', () => {
  assert.deepEqual(themeOptions.map(theme => theme.id), ['light-glass', 'dark-glass']);
  for (const saved of [...themeOptions.map(theme => theme.id), ...unsupported]) {
    const { root, values } = firstPaint(saved);
    const expected = resolveTheme(saved);
    assert.equal(root.dataset.palette, expected.id);
    assert.equal(root.dataset.theme, expected.mode);
    assert.equal(root.style.colorScheme, expected.mode);
    assert.equal(values.get('damdast-theme'), expected.id);
    assert.equal(values.get('financial-records'), 'keep');
    assert.equal(values.get('damdast-language'), 'en');
  }
  assert.ok(unsupported.every(value => !isTheme(value)));
  assert.equal(firstPaint('dark-glass', true).root.dataset.palette, 'light-glass');
});

test('runtime and bootstrap agree after reload; both choices persist across module navigation', async context => {
  const old = { localStorage: globalThis.localStorage, document: globalThis.document };
  context.after(() => { for (const [key, value] of Object.entries(old)) if (value === undefined) delete globalThis[key]; else globalThis[key] = value; });
  for (const saved of ['light-glass', 'dark-glass', ...unsupported]) {
    const fixture = firstPaint(saved);
    globalThis.localStorage = fixture.localStorage;
    const { document } = parseHTML('<html><head><meta name="theme-color"></head><body></body></html>');
    globalThis.document = document;
    const runtime = await import(`../src/DameDast.Web/wwwroot/i18n.js?reload=${saved}`);
    runtime.applyPreferences();
    assert.equal(runtime.getTheme(), fixture.root.dataset.palette);
    assert.equal(document.documentElement.dataset.palette, runtime.getTheme());
    for (const theme of themeOptions) {
      setTheme(theme.id); applyPreferences();
      assert.equal(getTheme(), theme.id);
      assert.equal(effectiveTheme(), theme.mode);
      assert.equal(document.querySelector('meta').content, theme.background);
      assert.equal(fixture.values.get('damdast-theme'), theme.id);
      assert.equal(firstPaint(theme.id).root.dataset.palette, theme.id);
    }
    setTheme('unsupported'); assert.equal(getTheme(), 'light-glass');
  }
});

test('appearance picker has exactly two accessible choices and a save action', () => {
  for (const selected of themeOptions.map(theme => theme.id)) {
    const { document } = parseHTML(themePicker(selected));
    assert.equal(document.querySelectorAll('input[type="radio"]').length, 2);
    assert.equal(document.querySelector('input:checked').value, selected);
    assert.ok(document.querySelector('fieldset legend').textContent);
    assert.ok(document.querySelector('[data-theme-form] button[type="submit"]'));
  }
});
const luminance = hex => {
  const c = hex.replace('#', '');
  const values = [0, 2, 4].map(i => parseInt(c.slice(i, i + 2), 16) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
  return values[0] * .2126 + values[1] * .7152 + values[2] * .0722;
};
const contrast = (a, b) => { const x = luminance(a), y = luminance(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
test('Blue Glass text, labels, links and action text meet WCAG AA against opaque fallback surfaces', () => {
  const css = fs.readFileSync(new URL('../src/DameDast.Web/wwwroot/platform/shared/tokens.css', import.meta.url), 'utf8');
  const blocks = css.match(/:root(?:\[data-palette="dark-glass"\])? \{[^}]*\}/g);
  const tokens = block => Object.fromEntries([...block.matchAll(/--([\w-]+):\s*(#[\da-f]+);/gi)].map(m => [m[1], m[2]]));
  const light = tokens(blocks[0]);
  for (const theme of [light, { ...light, ...tokens(blocks[1]) }]) {
    for (const key of ['ink', 'muted', 'faint', 'accent-ink']) assert.ok(contrast(theme[key], theme['surface-solid']) >= 4.5, key);
    assert.ok(contrast(theme['on-accent'], theme.action) >= 4.5);
  }
});
