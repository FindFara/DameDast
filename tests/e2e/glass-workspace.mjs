import { chromium } from "@playwright/test";
import assert from "node:assert/strict";

const root = process.env.DAMEDAST_UI_URL || "http://127.0.0.1:5000";
const browser = await chromium.launch({ executablePath:process.env.DAMEDAST_CHROMIUM || undefined, args:["--no-sandbox"] });
try {
  const page = await browser.newPage({ viewport:{width:1920,height:1080} });
  const errors = [];
  page.on("pageerror",error=>errors.push(error.message));
  await page.goto(root + "/?lang=fa");
  await page.waitForFunction(() => !!navigator.serviceWorker.controller && sessionStorage.getItem("damdast-refreshed-version") === document.querySelector('meta[name="damdast-version"]')?.content);
  await page.locator(".product-widget").first().waitFor();
  await page.evaluate(() => localStorage.setItem("damdast-theme","dark-glass"));
  for (const width of [1920,1440,1024,390]) {
    await page.setViewportSize({width,height:900});
    for (const palette of ["dark-glass","light-glass"]) {
      await page.evaluate(value=>localStorage.setItem("damdast-theme",value),palette);
      await page.reload();
      await page.locator(".product-widget").first().waitFor();
      assert.equal(await page.locator("html").getAttribute("data-palette"),palette);
      assert.equal(await page.locator(".product-topbar").count(),0);

      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth+1), "horizontal overflow "+width);
      const view = await page.locator("#view").boundingBox();
      if(width>=900) {
        const rail = await page.locator(".workspace-dashboard-nav").boundingBox();
        assert.ok(Math.abs(rail.width-64)<1);
        assert.ok(Math.abs(width-rail.x-rail.width-24)<1);
        assert.ok(Math.abs(rail.x-view.x-view.width-24)<1, JSON.stringify({width,rail,view,main:await page.locator("main").boundingBox(),body:await page.locator("body").boundingBox(),clientWidth:await page.evaluate(()=>document.documentElement.clientWidth)}));
        assert.ok(Math.abs(view.x-24)<1);
        assert.ok(Math.abs(view.width-(width-136))<1);
      } else {
        assert.equal(await page.locator(".workspace-dashboard-nav").isVisible(),false);
        assert.equal(await page.locator("#mobile-navigation").isVisible(),true);
      }
      if (width === 1440 && process.env.DAMEDAST_CI_SCREENSHOTS) {
        try { console.log("WORKSPACE_SCREENSHOT_" + palette + ":" + (await page.screenshot({type:"jpeg",quality:45,animations:"disabled",timeout:10000})).toString("base64")); }
        catch(reason) { console.log("Optional screenshot unavailable: " + reason.message); }
      }
    }
  }
  await page.setViewportSize({width:1440,height:900});
  const add = page.locator('[data-desk-action="add-bookmark"]').first();
  await add.click();
  const dialog = page.locator("#platform-dialog");
  await dialog.locator('[name="title"]').fill("Workspace bookmark");
  await dialog.locator('[name="url"]').fill("javascript:alert(1)");
  assert.equal(await dialog.locator('.bookmark-form [type="submit"]').isDisabled(),true);
  await dialog.locator('[name="url"]').fill("https://example.com/?hello=world");
  await dialog.locator('.bookmark-form [type="submit"]').click();
  await page.waitForFunction(() => !document.querySelector("#platform-dialog").open || document.querySelector(".bookmark-error")?.textContent.trim());
  if (await dialog.isVisible()) throw new Error("Bookmark save: " + await dialog.locator(".bookmark-error").textContent());
  await page.locator('.desk-link-tiles a[title="Workspace bookmark"]').first().waitFor();
  await page.reload();
  await page.locator('.desk-link-tiles a[title="Workspace bookmark"]').first().waitFor();

  const search = page.locator("[data-platform-web-search] input");
  await search.fill("unfinished query");
  await page.evaluate(() => {
    localStorage.setItem("damdast-theme","system");
    window.dispatchEvent(new StorageEvent("storage",{key:"damdast-theme",newValue:"system"}));
  });
  await page.emulateMedia({colorScheme:"dark"});
  await page.waitForFunction(()=>document.documentElement.dataset.palette==="dark-glass");
  await page.emulateMedia({colorScheme:"light"});
  await page.waitForFunction(()=>document.documentElement.dataset.palette==="light-glass");
  assert.equal(await search.inputValue(),"unfinished query");
  assert.equal(await page.evaluate(()=>localStorage.getItem("damdast-theme")),"system");

  await page.goto(root+"/sarosamoon");
  const tasks = page.locator('[data-widget-type="sarosamoon.tasks"]');
  await tasks.waitFor();
  await tasks.locator('[data-panel-tab="notes"]').click();
  await tasks.locator("[data-note-draft]").fill("A private test note");
  await tasks.locator('[data-desk-action="notes-privacy"]').click();
  assert.equal(await tasks.locator("[data-note-draft]").count(),0);
  assert.equal((await tasks.textContent()).includes("A private test note"),false);
  await tasks.locator('[data-desk-action="notes-privacy"]').click();
  assert.equal(await tasks.locator("[data-note-draft]").inputValue(),"A private test note");
  await tasks.locator('[data-desk-action="save-note"]').click();
  await page.waitForFunction(()=>Array.from(document.querySelectorAll(".desk-task-items")).some(list=>list.textContent.includes("A private test note")));
  await page.reload();
  await tasks.waitFor();
  assert.ok((await tasks.textContent()).includes("A private test note"));

  await page.goto(root+"/");
  await page.locator(".product-widget").first().waitFor();
  await page.locator('.workspace-dashboard-nav [data-platform="edit-layout"]').click();
  const widget = page.locator('[data-widget-type="damedast.clock"]');
  const id = await widget.getAttribute("data-instance");
  await widget.locator('[data-grid="settings"]').click();
  await dialog.locator('[name="positionX"]').fill("0");
  await dialog.locator('[name="positionY"]').fill("18");
  await dialog.locator('[name="width"]').fill("5");
  await dialog.locator(".workspace-settings .platform-action").click();
  await dialog.waitFor({state:"hidden"});
  await page.reload();
  assert.match(await page.locator('[data-instance="'+id+'"]').getAttribute("style"),/grid-column:1\/span 5/);
  assert.match(await page.locator('[data-instance="'+id+'"]').getAttribute("style"),/grid-row:19\/span/);
  assert.deepEqual(errors,[]);
  console.log("Glass workspace: desktop/mobile geometry, both themes, system preference, bookmark persistence, note privacy/save, and layout persistence passed.");
} finally { await browser.close(); }
