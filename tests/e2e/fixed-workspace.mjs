import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const root=process.env.DAMEDAST_UI_URL || "http://127.0.0.1:5000";
const browser=await chromium.launch({executablePath:process.env.DAMEDAST_CHROMIUM || undefined,args:["--no-sandbox"]});
try {
 const page=await browser.newPage({viewport:{width:1440,height:900},locale:"fa-IR"});
 const errors=[];page.on("pageerror",error=>errors.push(error.message));
 await page.goto(root+"/?lang=fa");
 await page.waitForFunction(()=>!!navigator.serviceWorker.controller && sessionStorage.getItem("damdast-refreshed-version")===document.querySelector('meta[name="damdast-version"]')?.content);
 await page.locator(".product-widget").first().waitFor();
 for(const size of [{width:1920,height:1080},{width:1440,height:900},{width:1024,height:768},{width:390,height:844}]) {
  await page.setViewportSize(size);
  const geometry=await page.locator(".product-grid").evaluate(grid=>{
   const style=getComputedStyle(grid),box=grid.getBoundingClientRect();
   return {columns:style.gridTemplateColumns.split(/\s+/).length,rows:style.gridTemplateRows.split(/\s+/).length,
    fits:box.left>=0 && box.top>=0 && box.right<=innerWidth+1 && box.bottom<=innerHeight+1,
    documentFits:document.documentElement.scrollWidth<=innerWidth+1 && document.documentElement.scrollHeight<=innerHeight+1,
    childrenFit:[...grid.querySelectorAll(".product-widget")].every(card=>{
     const b=card.getBoundingClientRect();return b.left>=box.left-1 && b.right<=box.right+1 && b.top>=box.top-1 && b.bottom<=box.bottom+1;
    })};
  });
  assert.equal(geometry.columns,15,JSON.stringify(geometry));
  assert.equal(geometry.rows,10,JSON.stringify(geometry));
  assert.ok(geometry.fits && geometry.documentFits && geometry.childrenFit,JSON.stringify(geometry));
  assert.equal(await page.locator(".product-grid>button").count(),0);
  const assertCellSpans=async()=>{
    const wrong=await page.locator(".product-grid").evaluate(grid=>{
      const css=getComputedStyle(grid),rows=css.gridTemplateRows.split(/\s+/).map(parseFloat),cols=css.gridTemplateColumns.split(/\s+/).map(parseFloat);
      const rowGap=parseFloat(css.rowGap),colGap=parseFloat(css.columnGap);
      return [...grid.querySelectorAll(".product-widget")].flatMap(card=>{
        const s=card.style,h=Number(s.getPropertyValue("--widget-height")),w=Number(s.getPropertyValue("--widget-width"));
        const y=Number(s.getPropertyValue("--widget-y")),x=Number(s.getPropertyValue("--widget-x"));
        const expectedH=rows.slice(y,y+h).reduce((a,b)=>a+b,0)+(h-1)*rowGap;
        const expectedW=cols.slice(x,x+w).reduce((a,b)=>a+b,0)+(w-1)*colGap;
        const b=card.getBoundingClientRect();
        return Math.abs(b.height-expectedH)>1 || Math.abs(b.width-expectedW)>1 ? [{type:card.dataset.widgetType,actualH:b.height,expectedH,actualW:b.width,expectedW}] : [];
      });
    });
    assert.deepEqual(wrong,[]);
  };
  await assertCellSpans();
  const edit=size.width>=900 ? page.locator('.workspace-dashboard-nav [data-platform="edit-layout"]') : page.locator('#mobile-navigation [data-platform="edit-layout"]');
  await edit.click();
  await assertCellSpans();
  if(size.width===1440 && process.env.DAMEDAST_CI_SCREENSHOTS)
    console.log("FIXED_EDIT_SCREENSHOT:"+(await page.screenshot({type:"jpeg",quality:45})).toString("base64"));
  await edit.click();

 }
 await page.setViewportSize({width:1440,height:900});
 const rail=page.locator(".workspace-dashboard-nav");
 await rail.locator('[data-platform="edit-layout"]').click();
 const calendar=page.locator('[data-widget-type="damedast.calendar"]');
 assert.equal(await calendar.locator('[data-desk-month="today"]').count(),0);
 assert.equal(await calendar.locator(".desk-calendar-links,a,hr").count(),0);
 const currentMonth=await calendar.locator("[data-desk-calendar]").getAttribute("data-desk-calendar");
 const previous=calendar.locator('[data-desk-month="-1"]'),next=calendar.locator('[data-desk-month="1"]');
 assert.equal(await previous.textContent(),"›");
 assert.equal(await next.textContent(),"‹");
 assert.ok((await previous.boundingBox()).x>(await next.boundingBox()).x);
 await previous.click();
 assert.equal(await calendar.locator('[data-desk-month="today"]').count(),1);
 await next.click();
 assert.equal(await calendar.locator("[data-desk-calendar]").getAttribute("data-desk-calendar"),currentMonth);
 assert.equal(await calendar.locator('[data-desk-month="today"]').count(),0);
 const gap=await calendar.evaluate(card=>{
  const label=card.querySelector(".desk-calendar-secondary").getBoundingClientRect();
  const days=card.querySelector(".desk-calendar-days").getBoundingClientRect();
  return days.top-label.bottom;
 });
 assert.ok(gap>=5,"secondary date needs spacing before weekday labels");
 await page.locator('[data-grid="add"]').click();
 await page.locator('[data-widget-key="damedast.gregorian-calendar"]').click();
 const gregorian=page.locator('[data-widget-type="damedast.gregorian-calendar"]');
 await gregorian.waitFor();
 assert.equal(await gregorian.evaluate(el=>el.style.getPropertyValue("--widget-width")),"3");
 assert.equal(await gregorian.evaluate(el=>el.style.getPropertyValue("--widget-height")),"3");
 assert.equal(await gregorian.locator('[data-desk-month="today"]').count(),0);
 const persianBefore=await calendar.locator("[data-desk-calendar]").getAttribute("data-desk-calendar");
 await gregorian.locator('[data-desk-month="-1"]').click();
 assert.equal(await gregorian.locator('[data-desk-month="today"]').count(),1);
 assert.equal(await calendar.locator("[data-desk-calendar]").getAttribute("data-desk-calendar"),persianBefore);
 await gregorian.locator('[data-desk-month="today"]').click();
 assert.equal(await gregorian.locator('[data-desk-month="today"]').count(),0);

 assert.equal(await calendar.evaluate(el=>el.style.getPropertyValue("--widget-width")),"3");
 assert.equal(await calendar.evaluate(el=>el.style.getPropertyValue("--widget-height")),"3");
 assert.equal(await calendar.locator('[data-grid="resize"]').count(),3);
 await page.locator('[data-grid="add"]').click();
 await page.locator('[data-widget-key="damedast.bookmark"]').click();
 const dialog=page.locator("#platform-dialog");
 await dialog.locator('[name="title"]').fill("My bookmark");
 await dialog.locator('[name="url"]').fill("https://example.com");
 await dialog.locator(".workspace-settings .platform-action").click();
 await dialog.waitFor({state:"hidden"});
 const bookmark=page.locator('[data-widget-type="damedast.bookmark"]');
 await bookmark.waitFor();
 assert.equal(await bookmark.evaluate(el=>el.style.getPropertyValue("--widget-width")),"1");
 assert.equal(await bookmark.evaluate(el=>el.style.getPropertyValue("--widget-height")),"1");
 await bookmark.locator('[data-grid="resize"][data-resize-axis="width"]').focus();
 await page.keyboard.press("ArrowRight"); // RTL: shrink to the one-cell minimum.
 assert.equal(await bookmark.evaluate(el=>el.style.getPropertyValue("--widget-width")),"1");
 await page.reload();await bookmark.waitFor();
 assert.equal(await bookmark.locator(".workspace-bookmark").getAttribute("href"),"https://example.com/");
 await rail.locator('[data-platform="edit-layout"]').click();
 const grip=bookmark.locator('[data-grid="move"]');
 const before=await bookmark.getAttribute("style");
 const box=await grip.boundingBox();
 const delta=await page.locator(".product-grid").evaluate(grid=>parseFloat(getComputedStyle(grid).gridTemplateRows)+parseFloat(getComputedStyle(grid).rowGap));
 await page.mouse.move(box.x+12,box.y+12);await page.mouse.down();
 await page.mouse.move(box.x+12,box.y+12+delta,{steps:5});
 await page.keyboard.press("Escape");await page.mouse.up();
 assert.equal(await bookmark.getAttribute("style"),before);
 await rail.locator('[data-platform="settings"]').first().click();
 await page.locator("#workspace-settings-dialog").waitFor();
 await page.keyboard.press("Escape");
 await page.locator("#workspace-settings-dialog").waitFor({state:"hidden"});
 for(const hash of ["bookmarks","workbench"]) {
  await page.goto(root+"/#"+hash);await page.locator(".product-widget").first().waitFor();
  assert.equal(await page.locator("body").getAttribute("data-platform-page"),"workspace");
 }
 await page.goto(root+"/sarosamoon");await page.locator(".product-widget").first().waitFor();
 const tasks=page.locator('[data-widget-type="sarosamoon.tasks"]');
 console.log("TASK_GEOMETRY",await tasks.evaluate(card=>{
   const button=card.querySelector('[data-panel-tab="notes"]'),content=card.querySelector(".product-widget-content");
   const b=button.getBoundingClientRect();
   return {card:card.getBoundingClientRect().toJSON(),button:b.toJSON(),content:content.getBoundingClientRect().toJSON(),
    contentScroll:content.scrollTop,cardStyle:{display:getComputedStyle(card).display,height:getComputedStyle(card).height,overflow:getComputedStyle(card).overflow},
    hit:document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)?.outerHTML.slice(0,200)};
 }));
 await tasks.locator('[data-panel-tab="notes"]').click();
 await tasks.locator("[data-note-draft]").fill("Private draft");
 await tasks.locator('[data-desk-action="notes-privacy"]').click();
 assert.equal(await tasks.locator("[data-note-draft]").count(),0);
 assert.deepEqual(errors,[]);
 console.log("Fixed 15x10 board passed: viewport fit, empty cells, 3x3 calendar, 1x1 bookmark, persistence, resize handles, Escape rollback, settings and note privacy.");
}finally{await browser.close();}
