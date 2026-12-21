import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const root=process.env.DAMEDAST_UI_URL || "http://127.0.0.1:5000";
const browser=await chromium.launch({executablePath:process.env.DAMEDAST_CHROMIUM || undefined,args:["--no-sandbox"]});
try {
  const page=await browser.newPage({viewport:{width:1440,height:900},hasTouch:true,locale:"fa-IR"});
  const errors=[];
  page.on("pageerror",error=>errors.push(error.message));
  await page.goto(root+"/?lang=fa");
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller && sessionStorage.getItem("damdast-refreshed-version")===document.querySelector('meta[name="damdast-version"]')?.content);
  await page.locator(".product-widget").first().waitFor();
  const rail=page.locator(".workspace-dashboard-nav");
  assert.equal(await rail.locator('[data-platform="add-widget"],a[href="/#bookmarks"],a[href="/#workbench"],a[href="/#settings"]').count(),0);
  assert.equal(await rail.locator('.workspace-menu-utilities [data-platform="edit-layout"]').count(),1);
  // A sparse layout makes pointer geometry independent of other widgets' contents.
  const key=await page.evaluate(()=>{
    const key=Object.keys(localStorage).find(key=>key.startsWith("damedast:workspace:") && key.endsWith(":damedast"));
    const layout=JSON.parse(localStorage.getItem(key));
    const prices=layout.widgets.find(item=>item.widgetKey==="damedast.prices");
    Object.assign(prices,{positionX:0,positionY:12,width:6,height:4});
    localStorage.setItem(key,JSON.stringify(layout));
    return key;
  });
  await page.reload();
  await page.locator(".product-widget").first().waitFor();
  await rail.locator('[data-platform="edit-layout"]').click();
  assert.equal(await page.locator('.widget-auto-sized [data-grid="resize"]').count(),0);
  const prices=page.locator('[data-widget-type="damedast.prices"]');
  const corner=prices.locator('[data-resize-axis="both"]');
  await corner.scrollIntoViewIfNeeded();
  const start=await corner.boundingBox();
  const delta=await prices.evaluate(card=>{
    const css=getComputedStyle(card.parentElement);
    const tracks=css.gridTemplateColumns.split(/\s+/).map(parseFloat);
    return tracks.slice(4,6).reduce((sum,value)=>sum+value,0)+2*parseFloat(css.columnGap);
  });
  await page.mouse.move(start.x+start.width/2,start.y+start.height/2);
  await page.mouse.down();
  await page.mouse.move(start.x+start.width/2+delta,start.y+start.height/2-100,{steps:10});
  assert.equal(await prices.evaluate(card=>card.style.getPropertyValue("--widget-width")),"4");
  assert.equal(await prices.evaluate(card=>card.style.getPropertyValue("--widget-height")),"3");
  await page.mouse.up();
  await page.reload();
  await page.locator(".product-widget").first().waitFor();
  assert.equal(await prices.evaluate(card=>card.style.getPropertyValue("--widget-width")),"4");
  assert.equal(await prices.evaluate(card=>card.style.getPropertyValue("--widget-height")),"3");
  await rail.locator('[data-platform="edit-layout"]').click();
  await prices.locator('[data-resize-axis="height"]').focus();
  await page.keyboard.press("ArrowDown");
  await page.waitForFunction(()=>document.querySelector('[data-widget-type="damedast.prices"]').style.getPropertyValue("--widget-height")==="4");
  const original=await prices.getAttribute("style");
  await corner.scrollIntoViewIfNeeded();
  const cancelStart=await corner.boundingBox();
  await page.mouse.move(cancelStart.x+16,cancelStart.y+16);
  await page.mouse.down();
  await page.mouse.move(cancelStart.x+16,cancelStart.y-100,{steps:5});
  await page.keyboard.press("Escape");
  await page.mouse.up();
  assert.equal(await prices.getAttribute("style"),original);
  // A tap on a resize grip does not open a numeric settings form.
  await corner.click();
  assert.equal(await page.locator("#platform-dialog").isVisible(),false);
  await rail.locator('[data-platform="edit-layout"]').click();

  // Quick links grow with content rather than acquiring an inner scrollbar.
  for(let n=0;n<13;n++){
    await page.locator('[data-desk-action="add-bookmark"]').first().click();
    const dialog=page.locator("#platform-dialog");
    await dialog.locator('[name="title"]').fill("Sizing link "+n);
    await dialog.locator('[name="url"]').fill("https://example.com/"+n);
    await dialog.locator('[type="submit"]').click();
    await dialog.waitFor({state:"hidden"});
  }
  for(const width of [1440,1024,390]){
    await page.setViewportSize({width,height:900});
    for(const type of ["damedast.quick-links","damedast.calendar"]){
      const widget=page.locator('[data-widget-type="'+type+'"]');
      const fit=await widget.evaluate(card=>{
        const body=card.querySelector(".product-widget-content");
        const box=card.getBoundingClientRect();
        const content=body.getBoundingClientRect();
        return {height:box.height,overflow:getComputedStyle(body).overflowY,
          scrolls:body.scrollHeight>body.clientHeight+1 || body.scrollWidth>body.clientWidth+1,
          fits:content.bottom<=box.bottom+1};
      });
      assert.equal(fit.overflow,"visible",JSON.stringify({width,type,fit}));
      assert.equal(fit.scrolls,false,JSON.stringify({width,type,fit}));
      assert.equal(fit.fits,true,JSON.stringify({width,type,fit}));
      if(type.endsWith("calendar")) assert.ok(fit.height>=380);
    }
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  }
  await page.setViewportSize({width:1440,height:900});
  for(const hash of ["bookmarks","workbench"]){
    await page.goto(root+"/#"+hash);
    await page.locator(".product-widget").first().waitFor();
    assert.equal(await page.locator("body").getAttribute("data-platform-page"),"workspace");
    assert.equal(new URL(page.url()).hash,"");
  }
  await page.goto(root+"/#settings");
  const settings=page.locator("#workspace-settings-dialog");
  await settings.waitFor();
  assert.equal(await page.locator("body").getAttribute("data-platform-page"),"workspace");
  assert.equal(new URL(page.url()).hash,"");
  await page.keyboard.press("Escape");
  await settings.waitFor({state:"hidden"});

  for(const [type,verify] of [
    ["calculator",async card=>{
      await card.locator("[data-calculation]").fill("12+3*4");
      await card.locator('[type="submit"]').click();
      assert.match(await card.locator("[data-tool-output]").textContent(),/۲۴|24/);
    }],
    ["key-generator",async card=>{
      await card.locator('[data-tool-action="generate-key"]').click();
      assert.equal((await card.locator("[data-key-result]").inputValue()).length,32);
    }],
    ["stopwatch",async card=>{
      await card.locator('[data-clock-action="watch-start"]').click();
      assert.equal(await card.locator('[data-clock-action="watch-pause"]').isEnabled(),true);
      await card.locator('[data-clock-action="watch-pause"]').click();
    }]
  ]){
    await rail.locator('[data-platform="edit-layout"]').click();
    await page.locator('[data-grid="add"]').click();
    await page.locator('[data-widget-key="damedast.'+type+'"]').click();
    const card=page.locator('[data-widget-type="damedast.'+type+'"]');
    await card.waitFor();
    await rail.locator('[data-platform="edit-layout"]').click();
    await verify(card);
  }
  // The stacked mobile layout keeps the saved width and resizes height by touch.
  await page.setViewportSize({width:390,height:900});
  await page.locator('#mobile-navigation [data-platform="edit-layout"]').click();
  const mobileGrip=prices.locator('[data-resize-axis="both"]');
  await mobileGrip.scrollIntoViewIfNeeded();
  const box=await mobileGrip.boundingBox();
  const beforeHeight=await prices.evaluate(card=>Number(card.style.getPropertyValue("--widget-height")));
  const cdp=await page.context().newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:box.x+22,y:box.y+22}]});
  await cdp.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:box.x+22,y:box.y+122}]});
  await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
  await page.waitForFunction(height=>Number(document.querySelector('[data-widget-type="damedast.prices"]').style.getPropertyValue("--widget-height"))===height,beforeHeight+1);
  assert.equal(await prices.evaluate(card=>card.style.getPropertyValue("--widget-width")),"4");
  assert.deepEqual(errors,[]);
  console.log("Widget sizing passed: RTL pointer/keyboard/touch resize, save/reload, Escape rollback, auto-fit calendar/links, simplified rail, retired routes, popup settings and working tool widgets.");
} finally { await browser.close(); }
