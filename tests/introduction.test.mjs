import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {parseHTML} from 'linkedom';

const source = path => fs.readFileSync(new URL(`../src/DameDast.Web/${path}`, import.meta.url), 'utf8');
const markup = source('Areas/Introduction/Views/Home/Index.cshtml');
const bootstrap = source('wwwroot/intro/theme-init.js');
const script = source('wwwroot/intro/introduction.js');
function page({dark = false, saved, blockedStorage = false, now = '2026-11-29T12:00:00Z'} = {}) {
    const {document, Event} = parseHTML(markup.replace(/^@.*\n/gm, ''));
    document.querySelectorAll('input[type=checkbox]').forEach(input => { input.checked = input.hasAttribute('checked'); });
    const values = new Map([['damdast-theme', 'nord'], ...(saved ? [['damdast-intro-theme', saved]] : [])]);
    const media = {matches: dark, addEventListener: (_, fn) => { media.change = fn; }};
    const callbacks = [];
    const localStorage = {getItem(key) { if (blockedStorage) throw Error('blocked'); return values.get(key) || null; }, setItem(key, value) { if (blockedStorage) throw Error('blocked'); values.set(key, value); }};
    class FixedDate extends Date { constructor(...args) { super(...(args.length ? args : [now])); } }
    const context = vm.createContext({document, localStorage, matchMedia: () => media, Intl, Date: FixedDate, setInterval: fn => callbacks.push(fn)});
    vm.runInContext(bootstrap, context);
    vm.runInContext(script, context);
    const click = selector => document.querySelector(selector).dispatchEvent(new Event('click', {bubbles:true}));
    const key = (selector, name) => { const event = new Event('keydown', {bubbles:true, cancelable:true}); event.key = name; document.querySelector(selector).dispatchEvent(event); };
    return {document, values, media, callbacks, click, key, Event};
}

test('public themes follow system until explicitly chosen and never change the workspace palette', () => {
    const p = page({dark:true});
    assert.equal(p.document.documentElement.dataset.introTheme, 'dark');
    assert.equal(p.document.querySelector('button[data-intro-theme=dark]').getAttribute('aria-pressed'), 'true');
    p.media.change({matches:false});
    assert.equal(p.document.documentElement.dataset.introTheme, 'light');
    // Non-theme interactions must not accidentally freeze the system preference.
    p.click('#next-note');
    assert.equal(p.values.has('damdast-intro-theme'), false);
    p.click('.theme-toggle');
    assert.equal(p.values.get('damdast-intro-theme'), 'dark');
    assert.equal(p.values.get('damdast-theme'), 'nord');
    assert.equal(p.document.querySelector('meta[name=theme-color]').content, '#020617');
    p.media.change({matches:false});
    assert.equal(p.document.documentElement.dataset.introTheme, 'dark');
    p.click('button[data-intro-theme=light]');
    assert.equal(p.values.get('damdast-intro-theme'), 'light');
    assert.equal(page({saved:'dark'}).document.documentElement.dataset.introTheme, 'dark');
    const blocked = page({blockedStorage:true});
    blocked.click('.theme-toggle');
    assert.equal(blocked.document.documentElement.dataset.introTheme, 'dark');
    assert.equal(blocked.document.querySelectorAll('#demo-calendar .today').length, 1);
});

test('preview tabs support RTL keyboard navigation, focusability and a single visible panel', () => {
    const p = page();
    p.click('#tab-assets');
    assert.equal(p.document.getElementById('demo-assets').hidden, false);
    assert.equal(p.document.getElementById('demo-desk').hidden, true);
    p.key('#tab-assets', 'ArrowLeft');
    assert.equal(p.document.getElementById('demo-plan').hidden, false);
    p.key('#tab-plan', 'Home');
    assert.equal(p.document.getElementById('demo-desk').hidden, false);
    p.key('#tab-desk', 'ArrowRight');
    assert.equal(p.document.getElementById('demo-plan').hidden, false);
    p.key('#tab-plan', 'End');
    assert.equal(p.document.querySelectorAll('[role=tab][aria-selected=true]').length, 1);
    assert.equal(p.document.querySelectorAll('[role=tabpanel]:not([hidden])').length, 1);
});

test('mobile navigation closes on selection, outside click and Escape; demo content is transient', () => {
    const p = page();
    p.click('.menu-toggle');
    assert.equal(p.document.querySelector('.menu-toggle').getAttribute('aria-expanded'), 'true');
    p.click('#site-navigation a');
    assert.equal(p.document.querySelector('.menu-toggle').getAttribute('aria-expanded'), 'false');
    p.click('.menu-toggle'); p.key('.menu-toggle', 'Escape');
    assert.equal(p.document.querySelector('.menu-toggle').getAttribute('aria-expanded'), 'false');
    p.click('.menu-toggle'); p.click('#hero-title');
    assert.equal(p.document.querySelector('.menu-toggle').getAttribute('aria-expanded'), 'false');
    const tasks = [...p.document.querySelectorAll('[data-demo-task]')];
    assert.equal(p.document.getElementById('task-progress').textContent, '۱ از ۳');
    tasks[0].checked = true; tasks[1].checked = true;
    tasks[1].dispatchEvent(new p.Event('change'));
    assert.equal(p.document.getElementById('task-progress').textContent, '۲ از ۳');
    const title = p.document.getElementById('demo-note-title').textContent;
    p.click('#next-note');
    assert.notEqual(p.document.getElementById('demo-note-title').textContent, title);
    p.click('#next-note'); p.click('#next-note');
    assert.equal(p.document.getElementById('demo-note-title').textContent, title);
    assert.deepEqual([...p.values], [['damdast-theme','nord']]);
});

test('Persian calendar handles month starts and leap/non-leap Esfand without fixed demo dates', () => {
    for (const [now, expectedDay, monthLength] of [['2025-03-20T12:00:00Z','۳۰',30], ['2026-03-20T12:00:00Z','۲۹',29], ['2026-03-21T12:00:00Z','۱',31]]) {
        const p = page({now});
        assert.equal(p.document.querySelector('#demo-calendar .today').textContent, expectedDay);
        assert.equal(p.document.querySelectorAll('#demo-calendar>span:not([aria-hidden])').length, monthLength);
        assert.match(p.document.querySelector('[data-live-clock]').textContent, /^[۰-۹]{2}:[۰-۹]{2}$/);
        assert.equal(p.callbacks.length, 1);
    }
});
