import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';

const origin = process.env.DAMEDAST_UI_URL || 'http://127.0.0.1:3000';
const browser = await chromium.launch({ executablePath: process.env.DAMEDAST_CHROMIUM || undefined });
const sizes = [
  [1920, 1080, .85, 20], [1600, 900, .765, 19], [1440, 900, .7225, 18], [1366, 768, .6375, 17], [1024, 768, .6375, 17],
];
const products = [
  ['', '', '#workbench'], ['dastpor', '#workspace', '#transactions'],
  ['sarosamoon', '#workspace', '#tasks'], ['sarzaboon', '#workspace', '#languageVocabulary'],
];
const bounds = async locator => {
  await locator.waitFor();
  const fits = await locator.evaluate(node => {
    const rect = node.getBoundingClientRect();
    return rect.left >= -1 && rect.top >= -1 && rect.right <= innerWidth + 1 && rect.bottom <= innerHeight + 1;
  });
  assert.ok(fits, `Outside viewport: ${locator}`);
};
const savedLayouts = page => page.evaluate(() => Object.fromEntries(Object.entries(localStorage)
  .filter(([key]) => key.startsWith('damedast:workspace:'))));
const gridMetrics = page => page.locator('.product-grid').evaluate(grid => {
  const view = document.querySelector('#view');
  const style = getComputedStyle(grid), scale = Number(getComputedStyle(document.body).zoom);
  const tracks = value => value.split(/\s+/).map(length => parseFloat(length) * scale);
  const columns = tracks(style.gridTemplateColumns), rows = tracks(style.gridTemplateRows);
  const span = (tracks, gap, start, count) => tracks.slice(start, start + count).reduce((sum, length) => sum + length, 0) + (count - 1) * parseFloat(gap) * scale;
  const gridBox = grid.getBoundingClientRect(), viewBox = view.getBoundingClientRect();
  const contentWidth = element => {
    const style = getComputedStyle(element);
    return (element.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)) * scale;
  };
  const fillsWidth = Math.abs(viewBox.width - contentWidth(view.closest('main'))) < 1 && Math.abs(gridBox.width - contentWidth(view)) < 1;
  const canScroll = getComputedStyle(view).overflowY === 'auto';
  const bottomEdge = canScroll ? gridBox.bottom : Math.min(viewBox.bottom, innerHeight);
  const cards = [...grid.querySelectorAll('.product-widget')].map(card => {
    const [x, y, width, height] = ['x', 'y', 'width', 'height'].map(key => Number(card.style.getPropertyValue(`--widget-${key}`)));
    const box = card.getBoundingClientRect(), content = card.querySelector('.product-widget-content');
    const fits = box.left >= gridBox.left - 1 && box.top >= gridBox.top - 1 && box.right <= gridBox.right + 1 && box.bottom <= bottomEdge + 1;
    const matches = Math.abs(box.width - span(columns, style.columnGap, x, width)) < 1 && Math.abs(box.height - span(rows, style.rowGap, y, height)) < 1;
    const clips = getComputedStyle(content).overflowY === 'hidden' && content.scrollHeight > content.clientHeight + 2;
    return { id: card.dataset.instance, x, y, width, height, fits, matches, clips };
  });
  return { scale, columns, rows, cards, fillsWidth, timeOrigin: performance.timeOrigin,
    hidesScrollbar: getComputedStyle(view).scrollbarWidth === 'none' && view.offsetWidth === view.clientWidth,
    rowsOverflow: gridBox.bottom + view.scrollTop * scale > viewBox.bottom + 1,
    boardScrolls: view.scrollHeight > view.clientHeight + 1,
    pageScrolls: document.documentElement.scrollWidth > innerWidth + 1 || document.documentElement.scrollHeight > innerHeight + 1 || view.scrollWidth > view.clientWidth + 1 };
});

try {
  const page = await browser.newPage({ reducedMotion: 'reduce', serviceWorkers: 'block', viewport: { width: 1920, height: 1080 } });
  page.setDefaultTimeout(30000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  for (const [product, workspace, internal] of products) {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto(`${origin}/${product}?lang=fa${workspace}`, { waitUntil: 'domcontentloaded' });
    await page.locator('.product-widget').first().waitFor();
    const farWidgetId = product ? null : await page.evaluate(() => {
      const key = Object.keys(localStorage).find(key => key.startsWith('damedast:workspace:') && key.endsWith(':damedast'));
      const layout = JSON.parse(localStorage.getItem(key)), id = crypto.randomUUID();
      const calendar = layout.widgets.find(widget => widget.widgetKey === 'damedast.calendar');
      Object.assign(calendar, { width: 4, height: 4 });
      layout.widgets.push({ id, widgetKey: 'damedast.bookmark', width: 1, height: 1, positionX: 19, positionY: 0,
        configuration: { title: 'Wide layout', url: 'https://example.org/' } });
      localStorage.setItem(key, JSON.stringify(layout));
      return id;
    });
    if (farWidgetId) {
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.locator(`[data-instance="${farWidgetId}"]`).waitFor();
    }
    await page.evaluate(() => document.fonts.ready);
    const before = await savedLayouts(page), initial = await gridMetrics(page);
    const dock = page.locator('.workspace-dock');
    const dockAtFullScale = await dock.boundingBox();
    for (const [width, height, scale, deskColumns] of sizes) {
      const expectedColumns = product ? 15 : deskColumns;
      await page.setViewportSize({ width, height });
      await page.waitForFunction(count => Number(document.querySelector('.product-grid')?.style.getPropertyValue('--workspace-columns')) === count, expectedColumns);
      const result = await gridMetrics(page), label = `${product || 'damedast'} ${width}×${height}`;
      assert.ok(Math.abs(result.scale - scale) < .001, label);
      assert.equal(result.timeOrigin, initial.timeOrigin, label);
      assert.equal(result.rows.length, 10, label);
      assert.equal(result.columns.length, expectedColumns, label);
      assert.deepEqual(result.cards.filter(card => card.id !== farWidgetId), initial.cards.filter(card => card.id !== farWidgetId), label);
      if (farWidgetId) {
        const relocated = result.cards.find(card => card.id === farWidgetId);
        assert.ok(relocated.x < expectedColumns, label);
        if (expectedColumns === 20) assert.equal(relocated.x, 19, label);
        assert.ok(result.fillsWidth, label);
        assert.ok(result.rows.every(row => Math.abs(row - result.columns[0]) < .1), label);
        assert.ok(result.hidesScrollbar, label);
        assert.equal(result.boardScrolls, result.rowsOverflow, label);
        if (width === 1366) assert.ok(result.boardScrolls, label);
        if (result.boardScrolls) {
          const view = page.locator('#view');
          await view.evaluate(node => { node.scrollTop = 0; });
          const viewBox = await view.boundingBox();
          await page.mouse.move(viewBox.x + viewBox.width / 2, viewBox.y + 6);
          await page.mouse.wheel(0, height * 2);
          await page.waitForFunction(() => {
            const view = document.querySelector('#view');
            return view.scrollTop > 0 && view.querySelector('.product-grid').getBoundingClientRect().bottom <= view.getBoundingClientRect().bottom + 1;
          });
          await view.evaluate(node => { node.scrollTop = 0; });
        }
      } else {
        assert.equal(result.boardScrolls, false, label);
      }
      assert.ok(result.cards.every(card => card.fits && card.matches && !card.clips), `${label} ${JSON.stringify(result.cards)}`);
      assert.equal(result.pageScrolls, false, label);
      assert.ok(Math.abs((await dock.boundingBox()).width - dockAtFullScale.width * scale / initial.scale) < 2, label);
      if (!product) {
        const calendar = page.locator('.product-grid [data-widget-type="damedast.calendar"]');
        const days = calendar.locator('.desk-calendar-days time');
        assert.deepEqual(await calendar.evaluate(node => ['width', 'height'].map(size => Number(node.style.getPropertyValue(`--widget-${size}`)))), [4, 4], label);
        assert.ok(await days.evaluateAll(nodes => nodes.length >= 28 && nodes.every(node => {
          const fontSize = parseFloat(getComputedStyle(node).fontSize) * node.currentCSSZoom;
          const marker = node.getBoundingClientRect(), number = node.firstElementChild.getBoundingClientRect();
          return fontSize >= 9 && fontSize <= marker.width * .55 && number.width <= marker.width && number.height <= marker.height;
        })), label);
        assert.ok(await calendar.evaluate(widget => {
          const heading = widget.querySelector('.desk-calendar-heading');
          const title = heading.querySelector('strong').getBoundingClientRect();
          const [previous, next] = heading.querySelectorAll('button');
          const secondary = widget.querySelector('.desk-calendar-secondary');
          const weekdays = [...widget.querySelectorAll('.desk-weekday')];
          return title.left >= next.getBoundingClientRect().right && title.right <= previous.getBoundingClientRect().left &&
            title.height <= heading.getBoundingClientRect().height + 1 &&
            [secondary, ...weekdays].every(node => node.clientWidth > 0 && node.scrollWidth <= node.clientWidth + 1 && node.scrollHeight <= node.clientHeight + 1);
        }), label);
        const highlights = calendar.locator('.desk-calendar-days time:is([aria-current],.is-holiday)');
        assert.ok(await highlights.count() > 1, label);
        assert.ok(await highlights.evaluateAll(nodes => nodes.every(node => {
          const marker = node.getBoundingClientRect(), number = node.firstElementChild.getBoundingClientRect();
          return Math.abs(marker.width - marker.height) < .1 &&
            Math.abs(marker.left + marker.right - number.left - number.right) < 1.5 &&
            Math.abs(marker.top + marker.bottom - number.top - number.bottom) < 1.5;
        })), label);
      }

      await dock.locator('[data-platform="open-modules"]').click();
      await bounds(page.locator('#workspace-modules-menu:popover-open'));
      await page.keyboard.press('Escape');
      await dock.locator('[data-platform="add-widget"]').click();
      const picker = page.locator('#platform-dialog.widget-manager-dialog[open]');
      await bounds(picker);
      assert.equal(await picker.locator('.widget-create-form [name="title"]').count(), 0);
      await picker.locator('[data-widget-search]').fill('a');
      await picker.locator('header form[method="dialog"] button').first().press('Enter');
      await picker.waitFor({ state: 'hidden' });
      await dock.locator('[data-platform="profile"]').click();
      const account = page.locator('#workspace-account-menu:popover-open');
      await bounds(account);
      await account.locator('[data-account-menu="appearance"]').click();
      await bounds(page.locator('#workspace-settings-dialog[open]'));
      await page.keyboard.press('Escape');
      if (!product) {
        const prices = page.locator('.product-grid [data-widget-type="damedast.prices"]');
        await prices.hover();
        await prices.locator('[data-price-open]').click();
        const choices = prices.locator('[data-price-form]:popover-open');
        await bounds(choices);
        await choices.locator('[data-price-search]').press('Escape');
        await choices.waitFor({ state: 'hidden' });
      }
      console.log(`${label} layout and dialogs passed`);
    }
    assert.deepEqual(await savedLayouts(page), before);
    if (!product) {
      await page.setViewportSize({ width: 1366, height: 768 });
      await dock.locator('[data-platform="edit-layout"]').click();
      const deleteButtons = page.locator('.is-editing .widget-delete');
      assert.ok(await deleteButtons.evaluateAll(nodes => nodes.every(node => {
        const rect = node.getBoundingClientRect();
        return Math.abs(rect.width - rect.height) < .1 && getComputedStyle(node).borderRadius === '50%';
      })));
      const card = page.locator('.is-editing [data-widget-type="damedast.google-search"]');
      await card.scrollIntoViewIfNeeded();
      const box = await card.boundingBox();
      const { y, step } = await card.evaluate(node => {
        const style = getComputedStyle(node.parentElement);
        return { y: Number(node.style.getPropertyValue('--widget-y')),
          step: parseFloat(style.gridTemplateRows) + parseFloat(style.rowGap) };
      });
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      await page.locator('#view').evaluate((view, step) => { view.scrollTop -= step * .62; }, step);
      await page.waitForFunction(y => Number(document.querySelector('.is-editing [data-widget-type="damedast.google-search"]').style.getPropertyValue('--widget-y')) === y - 1, y);
      await page.mouse.up();
      await page.waitForFunction(y => Object.keys(localStorage).filter(key => key.startsWith('damedast:workspace:') && key.endsWith(':damedast')).some(key =>
        JSON.parse(localStorage.getItem(key)).widgets.some(widget => widget.widgetKey === 'damedast.google-search' && widget.positionY === y - 1)), y);
      await page.locator('.workspace-editbar [data-grid="edit"]').click();
      assert.ok(Object.values(await savedLayouts(page)).some(value => JSON.parse(value).widgets.some(widget => widget.widgetKey === 'damedast.google-search' && widget.positionY === y - 1)));
      await page.setViewportSize({ width: 1920, height: 1080 });
      await page.waitForFunction(id => document.querySelector(`[data-instance="${id}"]`)?.style.getPropertyValue('--widget-x') === '19', farWidgetId);
      const cellWidths = new Map();
      for (const [width, count] of [[1919, 19], [1599, 18], [1439, 17], [1023, 0], [1024, 17], [1440, 18], [1600, 19], [1920, 20]]) {
        await page.setViewportSize({ width, height: 1440 });
        await page.waitForFunction(expected => {
          const grid = document.querySelector('.has-desktop-columns > .product-grid');
          return Number(grid?.style.getPropertyValue('--workspace-columns') || 0) === expected;
        }, count);
        const grid = await gridMetrics(page);
        assert.ok(grid.fillsWidth, `Desk fills the available width at ${width}px`);
        cellWidths.set(width, grid.columns[0]);
      }
      assert.ok(cellWidths.get(1439) > cellWidths.get(1440), 'Fewer columns produce wider cells');
      await page.setViewportSize({ width: 1366, height: 768 });
    }
    await page.goto(`${origin}/${product}?lang=en${internal}`, { waitUntil: 'domcontentloaded' });
    await page.locator('#view > *').first().waitFor();
    assert.equal(await page.locator('html').getAttribute('dir'), 'ltr');
    assert.ok(Math.abs(await page.locator('body').evaluate(node => Number(getComputedStyle(node).zoom)) - .6375) < .001);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    console.log(`Workspace and internal page passed at desktop scales for ${product || 'damedast'}`);
  }

  for (const width of [1919, 1599, 1439, 1023, 768, 390]) {
    await page.setViewportSize({ width, height: 1080 });
    const expected = width >= 1600 ? .765 : width >= 1440 ? .7225 : width >= 1024 ? .6375 : 1;
    assert.ok(Math.abs(await page.locator('body').evaluate(node => Number(getComputedStyle(node).zoom)) - expected) < .001, String(width));
  }
  const tablet = await browser.newPage({ hasTouch: true, viewport: { width: 1024, height: 768 } });
  await tablet.goto(origin, { waitUntil: 'domcontentloaded' });
  assert.equal(await tablet.locator('body').evaluate(node => Number(getComputedStyle(node).zoom)), 1);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
