import { chromium } from "@playwright/test";
import assert from "node:assert/strict";

const root = process.env.DAMEDAST_UI_URL || "http://127.0.0.1:3000";
const browser = await chromium.launch({
  executablePath: process.env.DAMEDAST_CHROMIUM || undefined,
  args: ["--no-sandbox"],
});
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, locale: "fa-IR" });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto(root + "/");
  await page.waitForFunction(() => !!navigator.serviceWorker.controller && sessionStorage.getItem("damdast-refreshed-version") === document.querySelector('meta[name="damdast-version"]')?.content);
  const products = [["/", "damedast", "دم‌دست"], ["/dastpor", "dastpor", "دست‌پر"],
    ["/sarosamoon", "sarosamoon", "سروسامون"], ["/sarzaboon", "sarzaboon", "سرزبون"]];
  for (const [path, key, title] of products) {
    await page.goto(root + path);
    await page.locator(".product-grid .product-widget").first().waitFor();
    assert.equal(await page.locator(".product-topbar").count(), 0);
    assert.equal(await page.locator("body").getAttribute("data-product"), key);
    assert.equal(await page.locator(".shell-tools").isVisible(), false);
    assert.equal(await page.locator(".workspace-dashboard-nav").isVisible(), true);
    assert.equal(await page.locator("html").getAttribute("dir"), "rtl");
    await page.locator(".product-grid").evaluate(grid => {
      if (grid.scrollWidth > grid.clientWidth + 2) throw Error("Workspace overflows");
    });
  }

  await page.goto(root + "/");
  const clock = page.locator("[data-platform-clock]").first();
  await clock.waitFor();
  assert.ok((await clock.textContent()).trim());
  const calendar = page.locator("[data-desk-calendar]").first();
  const currentMonth = await calendar.getAttribute("data-desk-calendar");
  await calendar.getByRole("button", { name: "ماه بعد" }).click();
  assert.notEqual(await calendar.getAttribute("data-desk-calendar"), currentMonth);
  await calendar.getByRole("button", { name: "ماه قبل" }).click();
  assert.equal(await calendar.getAttribute("data-desk-calendar"), currentMonth);
  assert.equal(await calendar.locator('[aria-current="date"]').count(), 1);
  await page.locator('.workspace-dashboard-nav [data-platform="edit-layout"]').click();
  const first = page.locator('[data-widget-type="damedast.clock"]');
  const id = await first.getAttribute("data-instance");
  const grip = await first.locator('[data-grid="move"]').boundingBox();
  const step = await page.locator(".product-grid").evaluate(grid => {
    const css = getComputedStyle(grid);
    return css.gridTemplateRows.split(/\s+/).slice(0,7).reduce((sum,value)=>sum+parseFloat(value),0)+parseFloat(css.rowGap)*7;
  });
  await page.mouse.move(grip.x + grip.width / 2, grip.y + grip.height / 2);
  await page.mouse.down();
  await page.mouse.move(grip.x + grip.width / 2, grip.y + grip.height / 2 + step, { steps: 10 });
  await page.mouse.up();
  const moved = page.locator(`[data-instance="${id}"]`);
  assert.ok((await moved.getAttribute("style")).includes("grid-row:8/span"));
  await moved.locator('[data-grid="settings"]').click();
  assert.equal(await page.locator('#platform-dialog input[type="number"]').count(),0);
  await page.locator('#platform-dialog [name="title"]').fill("My clock");
  await page.locator("#platform-dialog .platform-action").click();
  await page.locator("#platform-dialog").waitFor({state:"hidden"});
  assert.equal(await moved.getAttribute("aria-label"),"My clock");
  await page.locator('[data-grid="add"]').click();
  const libraryBefore = await page.locator(".widget-library [data-widget-key]").count();
  assert.ok(libraryBefore >= 5);
  assert.equal(await page.locator('.widget-library [data-widget-key]:not([data-widget-key^="damedast."])').count(), 0);
  const numberOfWidgets = await page.locator(".product-widget").count();
  await page.locator('.widget-library [data-widget-key="damedast.bookmarks"]').click();
  await page.locator(".product-widget").nth(numberOfWidgets).waitFor();
  await page.reload();
  await page.locator(".product-widget").nth(numberOfWidgets).waitFor();
  await page.locator('.workspace-dashboard-nav [data-platform="edit-layout"]').click();
  await page.getByRole("button", { name: "بازنشانی چیدمان" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "بازنشانی چیدمان" }).click();
  await page.locator("#platform-dialog").waitFor({ state: "hidden" });
  assert.equal(await page.locator(".product-widget").count(), numberOfWidgets);

  const rail = page.locator(".workspace-dashboard-nav");
  const defaultDesk = rail.locator('[data-workspace-product="damedast"]');
  const railLabel = defaultDesk.locator("span");
  assert.ok((await rail.boundingBox()).x > (await page.locator("#view").boundingBox()).x);
  assert.equal(await railLabel.evaluate(element => getComputedStyle(element).opacity), "0");
  await defaultDesk.hover();
  await page.waitForFunction(() => getComputedStyle(document.querySelector(".workspace-dashboard-nav [data-workspace-product] span")).opacity === "1");
  await page.mouse.move(0, 0);
  await page.keyboard.press("Tab");
  await defaultDesk.focus();
  assert.equal(await defaultDesk.evaluate(element => element.matches(":focus-visible")), true);
  const avatar = rail.getByRole("button", { name: "حساب و تنظیمات" });
  const settings = page.locator("#workspace-settings-dialog");
  await avatar.click();
  await settings.waitFor();
  const settingsNav = settings.locator(".settings-submenu");
  const appearance = settings.locator('[data-setting-group="appearance"]');
  assert.ok((await settingsNav.boundingBox()).x > (await appearance.boundingBox()).x);
  await settingsNav.locator('[data-settings-section="account"]').click();
  assert.equal(await settings.locator('[data-setting-group="account"]').isVisible(), true);
  assert.equal(await appearance.isVisible(), false);
  await page.keyboard.press("Escape");
  await settings.waitFor({ state: "hidden" });
  assert.equal(await avatar.evaluate(element => element === document.activeElement), true);
  assert.equal(await page.locator("body").getAttribute("data-platform-page"), "workspace");
  assert.equal(await rail.locator("[data-workspace-product]").first().getAttribute("data-workspace-product"), "damedast");
  await rail.getByRole("button", { name: "افزودن ماژول" }).click();
  const choice = page.locator('[data-application="dastpor"]');
  if (await choice.getAttribute("aria-pressed") === "true") {
    await choice.click();
    await rail.getByRole("button", { name: "افزودن ماژول" }).click();
  }
  await choice.click();
  await rail.locator('[data-workspace-product="dastpor"]').click();
  await page.locator(".product-widget").first().waitFor();
  assert.equal(await page.locator(".product-tabs").count(), 0);
  assert.equal(await page.locator("body").getAttribute("data-product"), "dastpor");
  assert.equal(await rail.locator(".workspace-menu-utilities a").count(),0);
  assert.equal(await rail.locator('.workspace-menu-utilities [data-platform="settings"]').count(),1);
  await page.getByRole("link", { name: "باز کردن محصول" }).click();
  await page.locator(".product-tabs").waitFor();
  assert.equal(await rail.count(), 0);
  assert.equal(await page.locator(".shell-tools").isVisible(), true);

  await page.goto(root + "/sarosamoon#routines");
  await page.getByRole("button", { name: "قالب‌ها" }).click();
  await page.getByRole("button", { name: /ورزش/ }).click();
  await page.getByRole("dialog").getByRole("button", { name: "ذخیره", exact: true }).click();
  await page.locator(".routine-card").getByRole("heading", { name: "ورزش" }).waitFor();
  await page.getByRole("button", { name: "ثبت فعالیت" }).click();
  await page.getByRole("button", { name: "انجام شد", exact: true }).click();
  await page.getByText("تکمیل‌شده", { exact: true }).waitFor();

  if (process.env.DAMEDAST_SCREENSHOTS)
    await page.screenshot({ path: process.env.DAMEDAST_SCREENSHOTS + "/routine-desktop.png", fullPage: true });

  for (const [width, height] of [[1440, 900], [390, 844]]) {
    await page.setViewportSize({ width, height });
    for (const [theme, palette] of [["dark", "dark-green"], ["light", "white-green"]]) {
      await page.evaluate(palette => localStorage.setItem("damdast-theme", palette), palette);
      for (const [path, key] of products) {
        await page.goto(root + path);
        await page.locator(".product-grid .product-widget").first().waitFor();
        assert.equal(await page.locator("body").getAttribute("data-product"), key);
    assert.equal(await page.locator(".shell-tools").isVisible(), false);
    assert.equal(await page.locator(".workspace-dashboard-nav").isVisible(), width >= 900);
        assert.equal(await page.locator("html").getAttribute("data-theme"), theme);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), key);
        if (process.env.DAMEDAST_SCREENSHOTS && theme === "light")
          await page.screenshot({ path: process.env.DAMEDAST_SCREENSHOTS + `/${key}-${width}.png`, fullPage: true });
      }
    }
  }
  const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await mobile.goto(root + "/");
  await mobile.waitForFunction(() => !!navigator.serviceWorker.controller && sessionStorage.getItem("damdast-refreshed-version") === document.querySelector('meta[name="damdast-version"]')?.content);
  const mobileAvatar = mobile.locator('#mobile-navigation [data-platform="settings"]');
  const mobileSettings = mobile.locator("#workspace-settings-dialog");
  assert.equal(await mobileSettings.isVisible(), false);
  await mobileAvatar.tap();
  await mobileSettings.waitFor();
  assert.ok(await mobileSettings.evaluate(dialog => dialog.scrollWidth <= dialog.clientWidth + 1));
  await mobileSettings.getByRole("button", { name: "بستن" }).tap();
  await mobileSettings.waitFor({ state: "hidden" });
  await mobile.close();

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(root + "/sarzaboon?lang=en");
  await page.locator(".product-widget").first().waitFor();
  assert.equal(await page.locator("html").getAttribute("dir"), "ltr");
  assert.ok((await rail.boundingBox()).x > (await page.locator("#view").boundingBox()).x);
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await page.context().setOffline(true);
  await page.goto(root + "/dastpor");
  await page.locator(".product-widget").first().waitFor();
  await page.context().setOffline(false);
  assert.deepEqual(errors, []);
  console.log("Four products in RTL desktop/mobile light/dark, English LTR, widget drag/resize/reset, application activation, routine check-in and offline PWA passed.");
} finally {
  await browser.close();
}
