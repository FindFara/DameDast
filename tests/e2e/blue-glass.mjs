import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';

const root = process.env.DAMEDAST_UI_URL || 'http://127.0.0.1:3000';
const browser = await chromium.launch({ executablePath: process.env.DAMEDAST_CHROMIUM || undefined, args: ['--no-sandbox'] });
try {
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  const page = await context.newPage(), errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const open = async path => {
    await page.goto(root + path);
    if (!path.startsWith('/intro') && !path.startsWith('/extension')) {
      await page.waitForFunction(() => !!navigator.serviceWorker.controller && sessionStorage.getItem('damdast-refreshed-version') === document.querySelector('meta[name="damdast-version"]')?.content);
      await page.locator('body[data-product]').waitFor();
    }
  };
  await open('/');
  await page.evaluate(() => { localStorage.setItem('damdast-theme', 'retired-palette'); localStorage.setItem('blue-glass-unrelated', 'preserved'); });
  await page.reload(); await page.locator('.product-widget').first().waitFor();
  assert.equal(await page.locator('html').getAttribute('data-palette'), 'light-glass');
  assert.equal(await page.evaluate(() => localStorage.getItem('blue-glass-unrelated')), 'preserved');

  // Exercise the real appearance form, including its explicit save action.
  await page.locator('.workspace-dock [data-platform="profile"]').click();
  await page.locator('[data-account-menu="appearance"]').click();
  const settings = page.locator('#workspace-settings-dialog');
  await settings.waitFor();
  assert.equal(await settings.locator('input[name="themeChoice"]').count(), 2);
  await settings.locator('.theme-palette-option:has(input[value="dark-glass"])').click();
  await settings.locator('[data-theme-form] button[type="submit"]').click();
  assert.equal(await page.locator('html').getAttribute('data-palette'), 'dark-glass');
  await page.keyboard.press('Escape');

  for (const theme of ['dark-glass', 'light-glass']) {
    await page.evaluate(async value => (await import('/i18n.js')).setTheme(value), theme);
    for (const route of ['/', '/dastpor', '/dastpor#workspace', '/sarosamoon', '/sarzaboon', '/sarosamoon#tasks', '/sarzaboon#languageVocabulary']) {
      await open(route);
      const workspace = route === '/' || route.endsWith('#workspace') || ['/sarosamoon', '/sarzaboon'].includes(route);
      await page.locator(route === '/dastpor' ? '.dastpor-dashboard' : workspace ? '.product-widget' : '#view > *').first().waitFor();
      assert.equal(await page.locator('html').getAttribute('data-palette'), theme, route);
      const state = await page.evaluate(() => ({
        bg: getComputedStyle(document.body).getPropertyValue('--bg').trim(),
        surface: getComputedStyle(document.body).getPropertyValue('--platform-surface').trim(),
        shared: getComputedStyle(document.documentElement).getPropertyValue('--surface').trim(),
        overflow: document.documentElement.scrollWidth > innerWidth + 2,
      }));
      assert.equal(state.surface, state.shared, route + ' overrides the shared surface');
      assert.equal(state.overflow, false, route + ' horizontal overflow');
      assert.equal(state.bg.toLowerCase(), theme === 'dark-glass' ? '#071523' : '#e8f4ff');
    }
    await open('/dastpor?demo=1'); await page.locator('.dastpor-dashboard').waitFor();
    if (await page.locator('[data-product-action="privacy"]').getAttribute('aria-pressed') === 'true') await page.locator('[data-product-action="privacy"]').click();
    await page.locator('.dastpor-donut').waitFor();
    const expected = await page.evaluate(async () => {
      const { loadSpace } = await import('/store.js');
      const { materialize, today } = await import('/finance.js');
      const { overviewData } = await import('/platform/dastpor/overview-data.js');
      const { localizedNumber } = await import('/i18n.js');
      const data = overviewData(materialize(await loadSpace('demo')), today());
      return { balance: localizedNumber(data.balance), count: data.activities.length };
    });
    assert.match(await page.locator('.dastpor-balance-value').innerText(), new RegExp(expected.balance));
    assert.equal(await page.locator('.dastpor-activity li').count(), expected.count);
    assert.equal(await page.locator('.dastpor-chart-card table').count(), 3);
    const bounds = await page.evaluate(() => {
      const box = selector => { const r = document.querySelector(selector).getBoundingClientRect(); return { left:r.left, right:r.right }; };
      return { activity:box('.dastpor-activity'), content:box('.dastpor-dashboard-content'), nav:box('.dastpor-sidebar') };
    });
    assert.ok(bounds.activity.right < bounds.content.left && bounds.content.right < bounds.nav.left);
    await page.locator('[data-product-action="privacy"]').click();
    assert.equal(await page.locator('.dastpor-chart-card table, [data-finance-chart], .dastpor-donut').count(), 0);
    await page.locator('[data-product-action="privacy"]').click();
    for (const width of [1920, 1440, 1024, 768, 390, 320]) {
      await page.setViewportSize({ width, height: width < 800 ? 844 : 1080 });
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 2), false, theme + ' ' + width);
      const cards = await page.locator('.dastpor-shortcuts a').evaluateAll(nodes => nodes.map(e => { const r=e.getBoundingClientRect(); return {width:r.width,height:r.height,top:r.top}; }));
      assert.equal(cards.length, 8); assert.ok(cards.every(card => Math.abs(card.width-card.height) < 1 && card.width >= 100 && Math.abs(card.top-cards[0].top) < 1));
      const track = page.locator('.dastpor-shortcuts');
      await track.evaluate(el => el.scrollLeft = 0);
      const overflow = await track.evaluate(el => el.scrollWidth > el.clientWidth + 2);
      if (overflow) {
        await page.locator('.dastpor-shortcut-next').waitFor({state:'visible'});
        await page.locator('.dastpor-shortcut-next').click();
        await page.waitForFunction(() => document.querySelector('.dastpor-shortcuts').scrollLeft < -20);
        await track.evaluate(el => el.scrollLeft = -el.scrollWidth);
        await page.locator('.dastpor-shortcut-next').waitFor({state:'hidden'});
      }
      if (width === 390) {
        await page.locator('.dastpor-mobile-nav [data-dastpor-toggle="menu"]').click();
        assert.equal(await page.locator('#dastpor-menu a[href="#reports"]').isVisible(), true);
        await page.keyboard.press('Escape');
      }
      if (process.env.DAMEDAST_SCREENSHOT_DIR && [1920,390].includes(width)) {
        await mkdir(process.env.DAMEDAST_SCREENSHOT_DIR, {recursive:true});
        await page.screenshot({ path: `${process.env.DAMEDAST_SCREENSHOT_DIR}/${theme}-${width}.png`, fullPage:true });
      }
    }
    await page.setViewportSize({width:1440,height:900});
    await open('/dastpor?lang=en'); await page.locator('.dastpor-dashboard').waitFor();
    assert.equal(await page.locator('html').getAttribute('dir'), 'ltr');
    assert.equal(await page.locator('.dastpor-shortcuts').getAttribute('dir'), 'rtl');
    await open('/intro');
    assert.equal(await page.locator('html').getAttribute('data-palette'), theme);
    await page.locator(`button[data-theme-choice="${theme === 'dark-glass' ? 'light-glass' : 'dark-glass'}"]`).click();
    const selected = await page.evaluate(() => localStorage.getItem('damdast-theme'));
    await open('/dastpor?lang=fa'); await page.locator('.dastpor-dashboard').waitFor();
    assert.equal(await page.locator('html').getAttribute('data-palette'), selected);
  }
  await page.emulateMedia({reducedMotion:'reduce'});
  assert.equal(await page.locator('.dastpor-shortcuts').evaluate(el => getComputedStyle(el).scrollBehavior), 'auto');
  await open('/extension/manager.html');
  assert.equal(await page.locator('html').getAttribute('data-palette'), await page.evaluate(() => localStorage.getItem('damdast-theme')));
  await page.locator('#theme').click();
  await page.reload();
  assert.equal(await page.locator('html').getAttribute('data-palette'), await page.evaluate(() => localStorage.getItem('damdast-theme')));
  assert.deepEqual(errors, []);
  console.log('Blue Glass: both themes, shared module tokens, real finance charts/privacy, square RTL carousel, responsive navigation, persistence, public/extension appearance and reduced motion passed.');
} finally { await browser.close(); }
