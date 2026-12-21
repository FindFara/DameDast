import { chromium } from "@playwright/test";
import assert from "node:assert/strict";

const root = process.env.DAMEDAST_UI_URL || "http://127.0.0.1:5000";
const browser = await chromium.launch({executablePath:process.env.DAMEDAST_CHROMIUM || undefined,args:["--no-sandbox"]});
try {
  const page = await browser.newPage({viewport:{width:390,height:640},hasTouch:true,isMobile:true,locale:"fa-IR"});
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on("pageerror",error=>errors.push(error.message));
  await page.goto(root+"/?lang=fa");
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller && sessionStorage.getItem("damdast-refreshed-version")===document.querySelector('meta[name="damdast-version"]')?.content);
  const dialog = page.locator("#platform-dialog");
  const inViewport = async locator => {
    const box = await locator.boundingBox();
    const viewport = page.viewportSize();
    assert.ok(box && box.x>=-1 && box.y>=-1 && box.x+box.width<=viewport.width+1 && box.y+box.height<=viewport.height+1, JSON.stringify({box,viewport}));
    assert.ok(await locator.evaluate(el=>el.scrollWidth<=el.clientWidth+1), "inner horizontal overflow");
  };
  const noOverflow = async () => assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"document overflow");
  for (const width of [320,360,390,430,768]) {
    for (const palette of ["dark-glass","light-glass"]) {
      await page.setViewportSize({width,height:640});
      await page.evaluate(value=>localStorage.setItem("damdast-theme",value),palette);
      await page.goto(root+"/");
      await page.locator(".product-widget").first().waitFor();
      await noOverflow();
      assert.equal(await page.locator(".workspace-dashboard-nav").isVisible(),false);
      await inViewport(page.locator("#mobile-navigation"));
      for(const button of await page.locator("#mobile-navigation button").all()) {
        const box=await button.boundingBox();
        assert.ok(box.width>=44 && box.height>=44);
      }
      assert.ok(await page.locator("[data-platform-web-search] input").evaluate(el=>parseFloat(getComputedStyle(el).fontSize)>=16));

      await page.locator('[data-desk-action="add-bookmark"]').first().tap();
      await inViewport(dialog);
      await dialog.locator('[name="title"]').fill("Mobile "+width+" "+palette);
      await dialog.locator('[name="url"]').fill("https://example.com/"+width);
      await dialog.locator('.bookmark-form [type="submit"]').tap();
      await dialog.waitFor({state:"hidden"});
      const menu=page.locator(".desk-bookmark-menu").first();
      await menu.locator("summary").tap();
      assert.equal(await menu.getAttribute("open"),"");
      await noOverflow();
      for(const button of await menu.locator("button").all()) {
        const box=await button.boundingBox();
        assert.ok(box.x>=0 && box.x+box.width<=width+1 && box.height>=44);
      }
      await menu.locator("summary").tap();

      assert.equal(await page.locator('#mobile-navigation [data-platform="add-widget"]').count(),0);
      await page.locator('#mobile-navigation [data-platform="edit-layout"]').tap();
      await page.locator('[data-grid="add"]').tap();
      await inViewport(dialog);
      assert.ok(await dialog.locator("[data-widget-key]").count()>0);
      await dialog.locator('header form button').tap();
      await dialog.waitFor({state:"hidden"});

      await page.locator('#mobile-navigation [data-platform="edit-layout"]').tap();
      await page.locator('[data-desk-action="add-bookmark"]').first().tap();
      await dialog.locator('[name="title"]').fill("Short viewport");
      await dialog.locator('[name="url"]').focus();
      await page.setViewportSize({width,height:360});
      await page.waitForFunction(()=>Math.abs(parseFloat(document.documentElement.style.getPropertyValue("--workspace-viewport-height"))-visualViewport.height)<2);
      await inViewport(dialog);
      await dialog.locator('[name="url"]').fill("https://example.com/keyboard");
      await dialog.locator('.bookmark-form [type="submit"]').scrollIntoViewIfNeeded();
      await inViewport(dialog.locator('.bookmark-form [type="submit"]'));
      await dialog.locator('header form button').tap();
      await dialog.waitFor({state:"hidden"});
      await page.setViewportSize({width,height:640});

      await page.locator('#mobile-navigation [data-platform="settings"]').tap();
      const settings=page.locator("#workspace-settings-dialog");
      await inViewport(settings);
      await page.keyboard.press("Escape");
      await settings.waitFor({state:"hidden"});
      assert.ok(await page.locator('#mobile-navigation [data-platform="settings"]').evaluate(el=>el===document.activeElement));
    }
  }
  await page.setViewportSize({width:740,height:360});
  await noOverflow();
  await inViewport(page.locator("#mobile-navigation"));
  await page.goto(root+"/sarosamoon");
  const tasks=page.locator('[data-widget-type="sarosamoon.tasks"]');
  await tasks.waitFor();
  await tasks.locator('[data-panel-tab="notes"]').tap();
  const draft=tasks.locator("[data-note-draft]");
  await draft.fill("Mobile draft");
  assert.ok(await draft.evaluate(el=>parseFloat(getComputedStyle(el).fontSize)>=16));
  await noOverflow();
  assert.deepEqual(errors,[]);
  console.log("Mobile workspace passed at 320/360/390/430/768 px in both themes, short/landscape viewports, touch controls, bookmark menus, dialogs, note input and focus restoration.");
} finally { await browser.close(); }
