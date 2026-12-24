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

  // Laptop readability is a viewport projection; returning to a large screen restores the original board.
  await open('/'); await page.locator('.product-widget').first().waitFor();
  const savedLayouts=await page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).filter(key=>key.startsWith('damedast:workspace:')).map(key=>[key,localStorage.getItem(key)])));
  for(const size of [{width:1366,height:768},{width:1440,height:900},{width:1536,height:864},{width:2560,height:1440}]) {
    await page.setViewportSize(size);
    await page.waitForFunction(({width})=>document.body.dataset.workspaceDensity===(width<1600?'comfortable':'adaptive'),size);
    const metrics=await page.locator('.product-grid').evaluate(grid=>{
      const styles=getComputedStyle(grid),view=document.querySelector('#view');
      return {cell:parseFloat(styles.gridTemplateColumns),rows:styles.gridTemplateRows.split(/\s+/).map(parseFloat),
        docWidth:document.documentElement.scrollWidth,docHeight:document.documentElement.scrollHeight,
        scroll:view.scrollHeight>view.clientHeight,overflow:getComputedStyle(view).overflowY,
        market:parseFloat(getComputedStyle(grid.querySelector('.desk-market-name b')).fontSize)};
    });
    assert.ok(metrics.cell>=80,JSON.stringify({size,metrics}));
    assert.ok(metrics.rows.every(row=>Math.abs(row-metrics.cell)<.1));
    assert.ok(metrics.docWidth<=size.width && metrics.docHeight<=size.height);
    if(size.width<1600) {
      assert.equal(metrics.overflow,'auto');assert.equal(metrics.scroll,true);assert.ok(metrics.market>=13);
      await page.locator('#view').evaluate(view=>view.scrollTop=view.scrollHeight);
      assert.ok(await page.locator('#view').evaluate(view=>view.scrollTop>0));
    }
  }
  assert.deepEqual(await page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).filter(key=>key.startsWith('damedast:workspace:')).map(key=>[key,localStorage.getItem(key)]))),savedLayouts);

  // All module workspaces use the same persistent navigation and right-edge mobile drawer.
  for(const theme of ['light-glass','dark-glass']) {
    await page.evaluate(async value=>(await import('/i18n.js')).setTheme(value),theme);
    for(const key of ['dastpor','sarosamoon','sarzaboon']) {
      await page.setViewportSize({width:1440,height:900});
      await open('/'+key+'?lang=fa');
      await page.locator('.module-sidebar').waitFor();
      const side=await page.locator('.module-sidebar').elementHandle();
      const routes=await page.locator('.module-sidebar nav a').evaluateAll(nodes=>nodes.map(el=>el.getAttribute('href')));
      await page.locator('.module-sidebar .module-profile').click();
      await page.locator('.module-account').waitFor();
      assert.equal(await page.locator('dialog[open],[popover]:popover-open').count(),0);
      assert.equal(await side.evaluate(el=>el===document.querySelector('.module-sidebar')),true);
      await page.locator('.module-sidebar .module-settings-entry').click();
      await page.locator('#view [data-module-settings-panel="account"]').waitFor();
      assert.equal(await page.locator('.module-sidebar [data-module-menu-context="settings"] a').first().getAttribute('href'),'#settings/account');
      await page.locator('.module-sidebar [data-module-settings-section="appearance"]').click();
      await page.locator('#view [data-theme-form]').waitFor();
      assert.equal(await side.evaluate(el=>el===document.querySelector('.module-sidebar')),true);
      assert.equal(await page.locator('.module-sidebar .module-back').isVisible(),false);
      await page.locator('.module-sidebar .module-settings-back').click();
      if(key!=='dastpor') {
        await page.locator('.product-widget').first().waitFor();
        const widgets=await page.locator('.product-widget').evaluateAll(nodes=>nodes.map(el=>el.dataset.instance));
        const controls=page.locator('.workspace-view-controls');
        assert.ok(await controls.evaluate(el=>el.getBoundingClientRect().bottom<=document.querySelector('.product-grid').getBoundingClientRect().top));
        await controls.locator('[data-platform="edit-layout"]').click();
        await page.locator('.workspace-editbar').waitFor();
        await page.locator('.workspace-editbar [data-grid="edit"]').click();
        await controls.locator('[data-platform="add-widget"]').click();
        await page.locator('#platform-dialog.widget-manager-dialog').waitFor();
        await page.keyboard.press('Escape');
        assert.deepEqual(await page.locator('.product-widget').evaluateAll(nodes=>nodes.map(el=>el.dataset.instance)),widgets);
      }
      for(const lang of ['fa','en']) {
        await page.setViewportSize({width:390,height:844});
        await open('/'+key+'?lang='+lang);
        const button=page.locator('.module-mobile-nav [data-module-toggle="menu"]');
        assert.equal(await button.textContent(),lang==='fa'?'منو':'Menu');
        assert.equal(await button.locator('svg').count(),0);
        assert.ok(await button.evaluate(el=>[...el.parentElement.children].every(other=>other.getBoundingClientRect().right<=el.getBoundingClientRect().right+.1)));
        await button.click();
        const drawer=page.locator('#module-menu');
        await page.waitForFunction(()=>{const box=document.querySelector('#module-menu').getBoundingClientRect();return Math.abs(box.right-innerWidth)<1});
        assert.deepEqual(await drawer.locator('nav a').evaluateAll(nodes=>nodes.map(el=>el.getAttribute('href'))),routes);
        assert.ok(await drawer.evaluate(el=>getComputedStyle(el,'::backdrop').backdropFilter.includes('blur')));
        assert.equal(await drawer.locator('.module-profile').isVisible(),true);
        await page.keyboard.press('Escape');
        await drawer.waitFor({state:'hidden'});
        await page.waitForFunction(()=>document.querySelector('[data-module-toggle="menu"]').getAttribute('aria-expanded')==='false');
        assert.equal(await button.getAttribute('aria-expanded'),'false');
        assert.equal(await button.evaluate(el=>el===document.activeElement),true);
        await button.click();
        await drawer.locator('.module-settings-entry').click();
        await page.locator('#view [data-module-settings-panel="account"]').waitFor();
        assert.equal(await page.locator('dialog[open]').count(),0);
        await button.click();
        assert.equal(await drawer.locator('.module-back').isVisible(),false);
        assert.equal(await drawer.locator('.module-profile').isVisible(),false);
        assert.equal(await drawer.locator('.module-settings-back').textContent(),lang==='fa'?'بازگشت':'Back');
        await drawer.locator('.module-settings-back').click();
        assert.equal(await page.locator('dialog[open]').count(),0);
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
      }
    }
  }
  await page.setViewportSize({width:1920,height:1080});
  await open('/?lang=fa'); await page.locator('.product-widget').first().waitFor();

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
    await open('/dastpor'); await page.locator('.dastpor-dashboard').waitFor();
    const sidebar = await page.locator('.module-sidebar').elementHandle();
    assert.equal(await page.locator('.module-sidebar a[href="/dastpor#workspace"]').count(), 0);
    assert.equal(await page.locator('.module-sidebar a.module-back[href="/"]').count(), 1);
    assert.equal(await page.locator('.module-sidebar > .module-sidebar-footer').evaluate(el => el.querySelector('[data-module-menu-context="main"]').lastElementChild.matches('.module-profile')), true);
    await page.setViewportSize({width:1440,height:600});
    const scroller = page.locator('.module-sidebar > .module-side-navigation');
    const savedScroll = await scroller.evaluate(el => { el.scrollTop=45; return el.scrollTop; });
    assert.equal(await scroller.evaluate(el => getComputedStyle(el).scrollbarWidth), 'thin');
    await page.locator('.module-sidebar .module-profile').click();
    await page.locator('.module-account').waitFor();
    assert.equal(await page.locator('dialog[open], #workspace-account-menu:popover-open').count(), 0);
    assert.equal(await sidebar.evaluate(el => el === document.querySelector('.module-sidebar')), true);
    assert.equal(await scroller.evaluate(el => el.scrollTop), savedScroll);
    assert.equal(await page.locator('.module-sidebar .module-profile').getAttribute('aria-current'), 'page');
    await page.locator('.module-sidebar a[href="#settings"]').click();
    await page.locator('#view [data-module-settings-panel="account"]').waitFor();
    const settingsMenu = page.locator('.module-sidebar > .module-side-navigation > [data-module-menu-context="settings"]');
    assert.equal(await settingsMenu.isVisible(), true);
    assert.equal(await settingsMenu.locator('a').first().getAttribute('href'), '#settings/account');
    assert.equal(await page.locator('.module-sidebar .module-back').isVisible(), false);
    assert.equal(await page.locator('.module-sidebar .module-profile').isVisible(), false);
    assert.equal(await page.locator('.module-sidebar .module-settings-back').textContent(), 'بازگشت');
    const backAtBottom = await page.locator('.module-sidebar .module-settings-back').evaluate(el => el.closest('.module-sidebar-footer') !== null);
    assert.equal(backAtBottom, true);
    await settingsMenu.locator('[data-module-settings-section="appearance"]').click();
    await page.locator('.module-settings [data-theme-form]').waitFor();
    assert.equal(await page.locator('dialog[open], #workspace-account-menu:popover-open').count(), 0);
    assert.equal(await sidebar.evaluate(el => el === document.querySelector('.module-sidebar')), true);
    assert.equal(await page.locator('.module-settings input[name="themeChoice"]').count(), 2);
    await settingsMenu.locator('[data-module-settings-section="notifications"]').click();
    await page.locator('#view [data-module-settings-panel="notifications"]').waitFor();
    assert.equal(await page.locator('.module-settings [data-notification-kind]').count(), 3);
    assert.equal(await page.locator('.module-settings [data-settings-section], .module-settings [data-grid]').count(), 0);
    const beforeNotifications = await page.evaluate(async () => (await import('/preferences.js')).preferences().notificationKinds);
    const financialNotice = page.locator('[data-notification-kind="installments"]');
    const checked = await financialNotice.isChecked();
    await financialNotice.setChecked(!checked);
    await page.waitForFunction(({checked}) => document.querySelector('[data-notification-kind="installments"]').checked !== checked, {checked});
    const afterNotifications = await page.evaluate(async () => (await import('/preferences.js')).preferences().notificationKinds);
    assert.deepEqual(afterNotifications.filter(kind => kind !== 'installments'), beforeNotifications.filter(kind => kind !== 'installments'));
    await page.locator('[data-notification-kind="installments"]').setChecked(checked);
    await page.locator('.module-sidebar a[data-module-page="moduleHome"]:visible').click();
    await page.locator('.dastpor-dashboard').waitFor();
    assert.equal(await sidebar.evaluate(el => el === document.querySelector('.module-sidebar')), true);
    await page.setViewportSize({width:1920,height:1080});
    await open('/dastpor?demo=1'); await page.locator('.dastpor-dashboard').waitFor();
    if (await page.locator('[data-product-action="privacy"]').getAttribute('aria-pressed') === 'true') await page.locator('[data-product-action="privacy"]').click();
    await page.locator('.dastpor-donut').waitFor();
    await page.locator('.module-sidebar a[href="#assets"]').click();
    await page.locator('.assets-dashboard .asset-metric').first().waitFor();
    await page.waitForFunction(() => {
      const nodes = [...document.querySelectorAll('.assets-dashboard .asset-metrics > .asset-metric')];
      return nodes.length === 4 && nodes.every(node => getComputedStyle(node,'::before').backgroundImage.includes('investment-'));
    });
    const artwork = await page.evaluate(() => [...document.querySelectorAll('.assets-dashboard .asset-metrics > .asset-metric')].map(node => ({image:getComputedStyle(node,'::before').backgroundImage, opacity:getComputedStyle(node,'::before').opacity, color:getComputedStyle(node).color, glass:getComputedStyle(node).backgroundImage, blur:getComputedStyle(node).backdropFilter})));
    for (const [i,name] of ['gold','portfo','funds','smart'].entries()) {
      assert.match(artwork[i].image, new RegExp('investment-'+name+'\\.webp'));
      assert.equal(artwork[i].color, 'rgb(24, 54, 83)');
      assert.equal(Number(artwork[i].opacity), .05);
      assert.match(artwork[i].glass, /linear-gradient/);
      assert.match(artwork[i].blur, /blur/);
    }
    await page.goto(root+'/dastpor?demo=1'); await page.locator('.dastpor-dashboard').waitFor();
    if (await page.locator('[data-product-action="privacy"]').getAttribute('aria-pressed') === 'true') await page.locator('[data-product-action="privacy"]').click();
    const expected = await page.evaluate(async () => {
      const { loadSpace } = await import('/store.js');
      const { materialize, today } = await import('/finance.js');
      const { overviewData } = await import('/platform/dastpor/overview-data.js');
      const { localizedNumber } = await import('/i18n.js');
      const data = overviewData(materialize(await loadSpace('demo')), today());
      return { balance: localizedNumber(data.balance), income: localizedNumber(data.income), expense: localizedNumber(data.expense), count: data.activities.length };
    });
    assert.match(await page.locator('.dastpor-balance-value').innerText(), new RegExp(expected.balance));
    assert.equal(await page.locator('[data-balance-stat="income"] strong').textContent(), expected.income);
    assert.equal(await page.locator('[data-balance-stat="expense"] strong').textContent(), expected.expense);
    assert.equal(await page.locator('.dastpor-balance [data-balance-stat]').count(), 0);
    assert.equal(await page.locator('.dastpor-activity li').count(), expected.count);
    assert.equal(await page.locator('.dastpor-chart-card table').count(), 3);
    const bounds = await page.evaluate(() => {
      const box = selector => { const r = document.querySelector(selector).getBoundingClientRect(); return { left:r.left, right:r.right }; };
      return { activity:box('.dastpor-activity'), content:box('.dastpor-dashboard-content'), nav:box('.module-sidebar') };
    });
    assert.ok(bounds.activity.right < bounds.content.left && bounds.content.right < bounds.nav.left);
    await page.locator('[data-product-action="privacy"]').click();
    assert.equal(await page.locator('.dastpor-chart-card table, [data-finance-chart], .dastpor-donut').count(), 0);
    await page.locator('[data-product-action="privacy"]').click();
    for (const width of [1920, 1440, 1024, 768, 390, 320]) {
      await page.setViewportSize({ width, height: width < 800 ? 844 : 1080 });
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 2), false, theme + ' ' + width);
      const summary=await page.locator('.dastpor-balance-summary').evaluate(el=>{
        const total=el.querySelector('.dastpor-balance').getBoundingClientRect();
        return {count:el.querySelectorAll('article').length, separate:[...el.querySelectorAll('[data-balance-stat]')].every(card=>card.getBoundingClientRect().top>=total.bottom+8)};
      });
      assert.equal(summary.count,3); assert.equal(summary.separate,true);
      const cards = await page.locator('.dastpor-shortcuts a').evaluateAll(nodes => nodes.map(e => { const r=e.getBoundingClientRect(); return {width:r.width,height:r.height,top:r.top}; }));
      assert.equal(cards.length, 8); assert.ok(cards.every(card => Math.abs(card.width-card.height) < 1 && card.width >= 100 && Math.abs(card.top-cards[0].top) < 1));
      const track = page.locator('.dastpor-shortcuts');
      await track.evaluate(el => el.scrollLeft = 0);
      const overflow = await track.evaluate(el => el.scrollWidth > el.clientWidth + 2);
      await page.locator('.dastpor-shortcut-previous').waitFor({state:'hidden'});
      if (overflow) {
        await page.locator('.dastpor-shortcut-next').waitFor({state:'visible'});
        await page.locator('.dastpor-shortcut-next').click();
        await page.waitForFunction(() => document.querySelector('.dastpor-shortcuts').scrollLeft < -20);
        await page.locator('.dastpor-shortcut-previous').waitFor({state:'visible'});
        await track.evaluate(el => el.scrollLeft = -el.scrollWidth);
        await page.locator('.dastpor-shortcut-next').waitFor({state:'hidden'});
        const end = await track.evaluate(el=>el.scrollLeft);
        await page.locator('.dastpor-shortcut-previous').click();
        await page.waitForFunction(end => document.querySelector('.dastpor-shortcuts').scrollLeft > end + 20, end);
        await track.evaluate(el=>el.scrollLeft=0);
        await page.locator('.dastpor-shortcut-previous').waitFor({state:'hidden'});
        await page.locator('.dastpor-shortcut-next').waitFor({state:'visible'});
      } else {
        await page.locator('.dastpor-shortcut-next').waitFor({state:'hidden'});
      }
      if (width === 390) {
        await page.locator('.module-mobile-nav [data-module-toggle="menu"]').click();
        assert.equal(await page.locator('#module-menu a[href="#reports"]').isVisible(), true);
        await page.locator('#module-menu .module-settings-entry').click();
        await page.locator('#view [data-module-settings-panel="account"]').waitFor();
        assert.equal(await page.locator('dialog[open]').count(), 0);
        await page.locator('.module-mobile-nav [data-module-toggle="menu"]').click();
        assert.equal(await page.locator('#module-menu .module-back').isVisible(), false);
        assert.equal(await page.locator('#module-menu .module-profile').isVisible(), false);
        await page.locator('#module-menu [data-module-settings-section="appearance"]').click();
        await page.locator('#view [data-module-settings-panel="appearance"]').waitFor();
        assert.equal(await page.locator('dialog[open]').count(), 0);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 2), false);
        await page.reload();
        await page.locator('#view [data-module-settings-panel="appearance"]').waitFor();
        await page.locator('.module-mobile-nav [data-module-toggle="menu"]').click();
        await page.locator('#module-menu .module-settings-back').click();
        await page.locator('.dastpor-dashboard').waitFor();
        assert.equal(await page.locator('dialog[open]').count(), 0);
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
  console.log('Blue Glass: both themes, laptop readability without layout writes, shared module menus/settings, RTL/LTR right-edge mobile drawers, real finance charts/privacy, artwork, carousel, persistence and public/extension appearance passed.');
} finally { await browser.close(); }
