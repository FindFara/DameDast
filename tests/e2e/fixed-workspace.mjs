import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const root=process.env.DAMEDAST_UI_URL || "http://127.0.0.1:5000";
const browser=await chromium.launch({executablePath:process.env.DAMEDAST_CHROMIUM || undefined,args:["--no-sandbox"]});
try {
 const page=await browser.newPage({viewport:{width:1440,height:900},locale:"fa-IR"});
 const errors=[];page.on("pageerror",error=>errors.push(error.message));
 const weatherRequests=[];
 await page.route(/^https:\/\/weather\.runama\.com\/api\/weather\.php\?/,async route=>{
  const city=new URL(route.request().url()).searchParams.get("q");
  weatherRequests.push(city);
  await route.fulfill({status:200,headers:{"access-control-allow-origin":"*","content-type":"application/json"},body:JSON.stringify({
   location:{page:city==="شیراز"?"/iran/shiraz":"/iran/tehran"},
   current:{temperature:city==="شیراز"?18:8,weather_code:city==="شیراز"?0:3,description_fa:city==="شیراز"?"آفتابی":"ابری",description_en:city==="شیراز"?"Sunny":"Cloudy"},
   daily:[{temp_min:3,temp_max:20}]
  })});
 });
 await page.goto(root+"/?lang=fa");
 await page.waitForFunction(()=>!!navigator.serviceWorker.controller && sessionStorage.getItem("damdast-refreshed-version")===document.querySelector('meta[name="damdast-version"]')?.content);
 await page.locator(".product-widget").first().waitFor();
 const climate=page.locator('.product-grid [data-widget-type="damedast.clock"] .desk-weather');
 await climate.locator("[data-weather-temperature]").waitFor();
 assert.match(await climate.locator("[data-weather-temperature]").textContent(),/۸|8/);
 assert.equal(await climate.locator("[data-weather-source]").getAttribute("href"),"https://weather.runama.com/iran/tehran");
 await climate.locator('[data-desk-action="choose-weather-city"]').click();
 const cityDialog=page.locator("#platform-dialog .weather-city-form");
 await cityDialog.locator("[name=city]").fill("شیراز");await cityDialog.locator("[type=submit]").click();
 await climate.locator("[data-weather-temperature]").waitFor();
 assert.match(await climate.locator("[data-weather-temperature]").textContent(),/۱۸|18/);
 assert.ok(weatherRequests.includes("شیراز"));
 await page.reload();await climate.locator("[data-weather-temperature]").waitFor();
 assert.equal(await climate.getAttribute("data-weather-city"),"شیراز");
 assert.match(await climate.locator("[data-weather-temperature]").textContent(),/۱۸|18/);

 const geometry=async()=>{
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  const result=await page.locator(".product-grid").evaluate(grid=>{
   const style=getComputedStyle(grid),box=grid.getBoundingClientRect();
   const rows=style.gridTemplateRows.split(/\s+/).map(parseFloat),cols=style.gridTemplateColumns.split(/\s+/).map(parseFloat);
   const rg=parseFloat(style.rowGap),cg=parseFloat(style.columnGap);
   const wrong=[...grid.querySelectorAll(".product-widget")].flatMap(card=>{
    const s=card.style,h=Number(s.getPropertyValue("--widget-height")),w=Number(s.getPropertyValue("--widget-width")),x=Number(s.getPropertyValue("--widget-x")),y=Number(s.getPropertyValue("--widget-y")),b=card.getBoundingClientRect();
    const eh=rows.slice(y,y+h).reduce((a,b)=>a+b,0)+(h-1)*rg,ew=cols.slice(x,x+w).reduce((a,b)=>a+b,0)+(w-1)*cg;
    return Math.abs(b.height-eh)>1 || Math.abs(b.width-ew)>1 || b.left<box.left-1 || b.right>box.right+1 || b.top<box.top-1 || b.bottom>box.bottom+1 ? [{type:card.dataset.widgetType,height:b.height,eh,width:b.width,ew}] : [];
   });
   return {fullWidth:Math.abs(box.width-grid.parentElement.clientWidth)<1,cols:cols.length,rows:rows.length,square:cols.every(w=>rows.every(h=>Math.abs(w-h)<.1)),wrong,fits:box.left>=0 && box.top>=0 && box.right<=innerWidth+1 && box.bottom<=innerHeight+1 && document.documentElement.scrollWidth<=innerWidth+1 && document.documentElement.scrollHeight<=innerHeight+1};
  });
  assert.ok(result.cols>=15);assert.equal(result.rows,10);assert.ok(result.fullWidth,JSON.stringify(result));assert.ok(result.square,JSON.stringify(result));assert.ok(result.fits,JSON.stringify(result));assert.deepEqual(result.wrong,[]);
  assert.equal(await page.locator(".product-grid>button").count(),0);
 };
 const edit=async()=>{
  const button=page.locator('.workspace-dock [data-platform="edit-layout"]');
  await button.click();await page.locator(".workspace-editbar").waitFor();
 };
 const done=async()=>{await page.locator('.workspace-editbar [data-grid="edit"]').click();await page.locator(".workspace-editbar").waitFor({state:"hidden"});};
 const screenshot=async tag=>{if(process.env.DAMEDAST_CI_SCREENSHOTS)console.log(tag+":"+(await page.screenshot({type:"jpeg",quality:45})).toString("base64"));};

 const migratedTranslator=await page.evaluate(()=>{
  const key=Object.keys(localStorage).find(key=>key.startsWith("damedast:workspace:") && key.endsWith(":damedast"));
  const layout=JSON.parse(localStorage.getItem(key)),id=crypto.randomUUID(),scope=key.slice("damedast:workspace:".length,-":damedast".length);
  layout.widgets.find(item=>item.widgetKey==="damedast.tools").height=4;
  const retired=["banking","search","games","key-generator","calculator"].map(key=>"damedast."+key);
  for(const [index,widgetKey] of retired.entries())layout.widgets.push({id:crypto.randomUUID(),widgetKey,positionX:index,positionY:9,width:3,height:2,configuration:null});
  layout.widgets.push({id,widgetKey:"damedast.translator",positionX:0,positionY:6,width:3,height:3,configuration:{title:"My translator"}});
  localStorage.setItem(key,JSON.stringify(layout));
  localStorage.setItem("damedast:glass:"+scope+":"+id,JSON.stringify({translator:{source:"fa",target:"en",text:"متن محفوظ"}}));
  return id;
 });
 await page.reload();await page.locator(".product-widget").first().waitFor();
 assert.equal(await page.locator('[data-widget-type="damedast.translator"]').count(),0);
 const retired=["banking","search","games","key-generator","calculator"].map(key=>"damedast."+key);
 for(const key of retired)assert.equal(await page.locator('[data-widget-type="'+key+'"]').count(),0);
 assert.ok(await page.evaluate(keys=>{
  const storageKey=Object.keys(localStorage).find(key=>key.startsWith("damedast:workspace:") && key.endsWith(":damedast"));
  return JSON.parse(localStorage.getItem(storageKey)).widgets.every(item=>!keys.includes(item.widgetKey));
 },retired));
 const priceCard=page.locator('.product-grid [data-widget-type="damedast.prices"]');
 const openCurrencyPicker=async()=>{
  await priceCard.locator('[data-desk-action="choose-prices"]').click();
  await page.locator("#platform-dialog.currency-picker-dialog").waitFor();
 };
 await openCurrencyPicker();
 const currencyDialog=page.locator("#platform-dialog.currency-picker-dialog");
 const currencySearch=currencyDialog.locator("[data-currency-search]");
 const initialSymbols=await currencyDialog.locator('input[name="symbols"]:checked').evaluateAll(nodes=>nodes.map(el=>el.value));
 const assertCurrencyTiles=async()=>{
  const boxes=await currencyDialog.locator(".currency-picker-tile:visible").evaluateAll(nodes=>nodes.map(el=>{const b=el.getBoundingClientRect();return {x:b.x,y:b.y,w:b.width,h:b.height};}));
  assert.ok(boxes.every(box=>Math.abs(box.w-box.h)<3));
  for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){
   const a=boxes[i],b=boxes[j];
   assert.ok(Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)<1 || Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)<1,"Currency cards overlap");
  }
 };
 await assertCurrencyTiles();
 await screenshot("CURRENCY_PICKER_DESKTOP");
 assert.ok(await currencyDialog.locator(".currency-picker-mark img").count()>0);
 await currencySearch.focus();
 assert.equal(await currencySearch.evaluate(el=>getComputedStyle(el).outlineStyle),"none");
 assert.equal(await currencySearch.evaluate(el=>getComputedStyle(el.closest(".currency-picker-search")).outlineStyle),"solid");
 await currencySearch.fill("Ethereum");
 assert.equal(await currencyDialog.locator(".currency-picker-tile:visible").count(),1);
 await currencyDialog.locator('input[value="ETH"]').check();
 await currencySearch.fill("بیت");
 assert.equal(await currencyDialog.locator('input[value="BTC"]').isChecked(),true);
 assert.equal(await currencyDialog.locator(".currency-picker-tile:visible").count(),1);
 await currencySearch.fill("no-such-currency");
 assert.equal(await currencyDialog.locator(".currency-picker-empty").isVisible(),true);
 await currencySearch.fill("");
 assert.equal(await currencyDialog.locator('input[value="ETH"]').isChecked(),true);
 const extraSymbols=await currencyDialog.locator('input[name="symbols"]:not(:checked)').evaluateAll(nodes=>nodes.slice(0,3).map(el=>el.value));
 for(const symbol of extraSymbols)await currencyDialog.locator('input[value="'+symbol+'"]').check();
 assert.equal(await currencyDialog.locator('input[name="symbols"]:checked').count(),8);
 assert.equal(await currencyDialog.locator('input[name="symbols"]:not(:checked)').first().isDisabled(),true);
 for(const symbol of extraSymbols)await currencyDialog.locator('input[value="'+symbol+'"]').uncheck();
 await currencyDialog.locator('[type="submit"]').click();await currencyDialog.waitFor({state:"hidden"});
 await page.reload();await priceCard.waitFor();
 assert.deepEqual(await priceCard.locator("[data-market-symbol]").evaluateAll(nodes=>nodes.map(el=>el.dataset.marketSymbol)),[...initialSymbols,"ETH"]);
 assert.ok(await priceCard.locator(".desk-market-mark img").evaluateAll(nodes=>nodes.every(img=>img.complete && img.naturalWidth>0 && img.getAttribute("src").startsWith("/icons/markets/"))));
 const meta=await priceCard.locator('[data-market-symbol="ETH"] .desk-market-name small').textContent();
 assert.match(meta,/اتریوم/);assert.match(meta,/تومان|دلار/);
 const toolsCard=page.locator('.product-grid [data-widget-type="damedast.tools"]');
 assert.equal(await toolsCard.evaluate(el=>el.style.getPropertyValue("--widget-height")),"4");
 assert.equal(await priceCard.evaluate(el=>el.style.getPropertyValue("--widget-width")),"3");
 assert.equal(await toolsCard.locator(".desk-tools-icon-grid a span").count(),0);
 assert.ok(await toolsCard.locator(".desk-tools-icon-grid a").evaluateAll(nodes=>nodes.every(el=>el.getAttribute("aria-label") && el.querySelector("i svg,i img"))));
 assert.equal(await toolsCard.locator('[data-desk-action="configure-shortcuts"]').count(),0);
 await toolsCard.locator('[data-desk-action="choose-tools"]').click();
 const toolsDialog=page.locator("#platform-dialog.tools-picker-dialog");
 assert.equal(await toolsDialog.locator('input[type="url"]').count(),0);
 assert.equal(await toolsDialog.locator('input[value="gemini"]').isChecked(),true);
 await toolsDialog.locator('input[value="maps"]').uncheck();
 await toolsDialog.locator('[type="submit"]').click();await toolsDialog.waitFor({state:"hidden"});
 assert.equal(await toolsCard.locator('a[href="https://maps.google.com/"]').count(),0);
 await page.reload();await toolsCard.waitFor();
 assert.equal(await toolsCard.locator('a[href="https://maps.google.com/"]').count(),0);
 await toolsCard.locator('[data-desk-action="choose-tools"]').click();
 await toolsDialog.locator('input[value="maps"]').check();
 await toolsDialog.locator('[type="submit"]').click();await toolsDialog.waitFor({state:"hidden"});
 for(const size of [{width:2560,height:1080},{width:1920,height:1080},{width:1440,height:900},{width:1024,height:768},{width:390,height:844}]) {
  await page.setViewportSize(size);await geometry();
  const dock=await page.locator(".workspace-dock").evaluate(nav=>{
   const box=nav.getBoundingClientRect(),board=document.querySelector(".product-grid").getBoundingClientRect();
   return {centered:Math.abs(box.left+box.width/2-innerWidth/2)<1,fits:box.left>=0 && box.right<=innerWidth && box.bottom<=innerHeight-8,
    noScroll:nav.scrollWidth<=nav.clientWidth+1 && nav.scrollHeight<=nav.clientHeight+1,clear:board.bottom<=box.top,
    actions:[...nav.querySelectorAll("a,button")].every(el=>{const b=el.getBoundingClientRect();return b.width>=44 && b.height>=44;})};
  });
  assert.ok(dock.centered && dock.fits && dock.noScroll && dock.clear && dock.actions,JSON.stringify(dock));
  assert.equal(await page.locator(".workspace-dock a,.workspace-dock button").count(),7);
  assert.equal(await page.locator(".workspace-dashboard-nav").count(),0);
  assert.deepEqual(await page.locator(".workspace-dock-links [data-workspace-product]").evaluateAll(nodes=>nodes.map(el=>el.dataset.workspaceProduct)),["damedast","dastpor","sarosamoon","sarzaboon"]);
  if(size.width===1440)await screenshot("WORKSPACE_DOCK_DESKTOP");
  if(size.width===390) {
   await screenshot("WORKSPACE_DOCK_MOBILE");
   await page.locator('.workspace-dock [data-platform="profile"]').click();
   await page.locator("#workspace-account-menu").waitFor();
   await screenshot("ACCOUNT_POPOVER_MOBILE");
   await page.locator('#workspace-account-menu [data-account-menu="account"]').click();
   await page.locator("#workspace-settings-dialog").waitFor();
   assert.ok(await page.locator("#workspace-settings-dialog .settings-layout").evaluate(node=>node.clientHeight>0 && node.scrollWidth<=node.clientWidth+1));
   await page.keyboard.press("Escape");await page.locator("#workspace-settings-dialog").waitFor({state:"hidden"});
   await openCurrencyPicker();
   const tiles=await currencyDialog.locator(".currency-picker-tile:visible").evaluateAll(nodes=>nodes.map(el=>{const b=el.getBoundingClientRect();return {w:b.width,h:b.height};}));
   assert.ok(tiles.every(box=>Math.abs(box.w-box.h)<3),JSON.stringify(tiles.slice(0,5)));
   await assertCurrencyTiles();
   await screenshot("CURRENCY_PICKER_MOBILE");
   await page.keyboard.press("Escape");await currencyDialog.waitFor({state:"hidden"});
  }
  await edit();await geometry();
  assert.equal(await page.locator(".workspace-dock-shell").isVisible(),false);
  assert.equal(await page.locator("#mobile-navigation").isVisible(),false);
  assert.equal(await page.locator('[data-grid="resize"],[data-grid="settings"],[data-grid="move"]').count(),0);
  assert.equal(await page.locator('.is-editing .product-widget-content:not([inert])').count(),0);
  if(size.width===1440)await screenshot("WIDGET_EDIT_DESKTOP");
  if(size.width===390)await screenshot("WIDGET_EDIT_MOBILE");
  await done();
 }
 await page.setViewportSize({width:1440,height:900});
 assert.equal(await page.locator('.workspace-dock [data-platform="applications"]').count(),0);
 const settingsDialog=page.locator("#workspace-settings-dialog");
 const avatar=page.locator('.workspace-dock [data-platform="profile"]');
 const accountMenu=page.locator("#workspace-account-menu");
 await avatar.click();await accountMenu.waitFor();
 assert.equal(await avatar.getAttribute("aria-expanded"),"true");
 assert.equal(await accountMenu.locator(".account-avatar").count(),1);
 await screenshot("ACCOUNT_POPOVER_DESKTOP");
 await avatar.click();await accountMenu.waitFor({state:"hidden"});
 await avatar.click();await accountMenu.waitFor();
 await page.keyboard.press("Escape");await accountMenu.waitFor({state:"hidden"});
 await avatar.click();await accountMenu.waitFor();
 await accountMenu.locator('[data-account-menu="account"]').click();await settingsDialog.waitFor();
 assert.equal(await settingsDialog.locator(".settings-account-identity").count(),1);
 await screenshot("ACCOUNT_SETTINGS_DESKTOP");
 assert.equal(await settingsDialog.locator('[data-settings-section="account"]').getAttribute("aria-current"),"page");
 await page.keyboard.press("Escape");await settingsDialog.waitFor({state:"hidden"});
 await avatar.click();await accountMenu.locator('[data-account-menu="appearance"]').click();await settingsDialog.waitFor();
 assert.equal(await settingsDialog.locator('[data-settings-section="appearance"]').getAttribute("aria-current"),"page");
 await page.keyboard.press("Escape");await settingsDialog.waitFor({state:"hidden"});
 assert.equal(await avatar.evaluate(el=>el===document.activeElement),true);
 // Module tabs must stay visible and in the same order after opening each module home.
 const dockKeys=()=>page.locator(".workspace-dock-links [data-workspace-product]").evaluateAll(nodes=>nodes.map(el=>el.dataset.workspaceProduct));
 for(const key of ["dastpor","sarosamoon","sarzaboon"]) {
  await page.locator('.workspace-dock [data-workspace-product="'+key+'"]').click();
  await page.locator('body[data-product="'+key+'"]').waitFor();await page.locator(".product-widget").first().waitFor();
  assert.deepEqual(await dockKeys(),["damedast","dastpor","sarosamoon","sarzaboon"]);
  if(key==="sarzaboon"){
   const translator=page.locator('[data-instance="'+migratedTranslator+'"]');
   assert.equal(await translator.getAttribute("data-widget-type"),"sarzaboon.translator");
   assert.equal(await translator.locator('textarea[name="text"]').inputValue(),"متن محفوظ");
  }
  assert.equal(await page.locator('.workspace-dock [data-workspace-product="'+key+'"][aria-current="page"]').count(),1);
  // Going to the same module's home keeps all module links available.
  await Promise.all([
   page.waitForEvent("domcontentloaded"),
   page.locator('.workspace-dock [data-workspace-product="'+key+'"]').click()
  ]);
  await page.locator('body[data-product="'+key+'"]').waitFor();
  await page.locator('.workspace-dock [data-workspace-product="'+key+'"][aria-current="page"]').waitFor();
  await page.locator(".product-widget").first().waitFor();
  assert.deepEqual(await dockKeys(),["damedast","dastpor","sarosamoon","sarzaboon"]);
 }
 await page.locator('.workspace-dock [data-workspace-product="damedast"]').click();
 await page.locator('body[data-product="damedast"]').waitFor();await page.locator(".product-widget").first().waitFor();
 // The Widgets dock action opens the picker without entering edit mode.
 await page.locator('.workspace-dock [data-platform="add-widget"]').click();
 await page.locator("#platform-dialog.widget-manager-dialog").waitFor();
 assert.equal(await page.locator(".workspace-editbar").count(),0);
 const sizeDialog=page.locator("#platform-dialog");
 for(const key of retired)assert.equal(await sizeDialog.locator('[data-widget-key="'+key+'"]').count(),0);
 await sizeDialog.locator('[data-widget-key="damedast.tools"]').click();
 assert.deepEqual(await sizeDialog.locator("[data-widget-size]").evaluateAll(nodes=>nodes.map(el=>el.dataset.widgetSize)),["3x3","3x6","2x4","2x6"]);
 await sizeDialog.locator('[data-widget-size="2x6"]').click();
 await screenshot("TOOLS_ICON_PREVIEW");
 await sizeDialog.locator('[data-widget-key="damedast.prices"]').click();
 assert.deepEqual(await sizeDialog.locator("[data-widget-size]").evaluateAll(nodes=>nodes.map(el=>el.dataset.widgetSize)),["3x4","3x2","3x6"]);
 await page.keyboard.press("Escape");
 await page.locator("#platform-dialog").waitFor({state:"hidden"});
 const calendar=page.locator('.product-grid [data-widget-type="damedast.calendar"]');
 assert.equal(await calendar.locator('[data-desk-month="today"]').count(),0);
 assert.equal(await calendar.locator(".desk-calendar-links,a,hr").count(),0);
 const currentMonth=await calendar.locator("[data-desk-calendar]").getAttribute("data-desk-calendar");
 const previous=calendar.locator('[data-desk-month="-1"]'),next=calendar.locator('[data-desk-month="1"]');
 assert.equal(await previous.evaluate(el=>getComputedStyle(el).transform),"none");
 assert.equal(await previous.textContent(),"›");assert.equal(await next.textContent(),"‹");
 assert.ok((await previous.boundingBox()).x>(await next.boundingBox()).x);
 await previous.click();assert.equal(await calendar.locator('[data-desk-month="today"]').count(),1);
 await next.click();assert.equal(await calendar.locator("[data-desk-calendar]").getAttribute("data-desk-calendar"),currentMonth);
 assert.equal(await calendar.locator('[data-desk-month="today"]').count(),0);
 assert.ok(await calendar.evaluate(card=>card.querySelector(".desk-calendar-days").getBoundingClientRect().top-card.querySelector(".desk-calendar-secondary").getBoundingClientRect().bottom>=5));
 await edit();
 await page.locator('[data-grid="reset"]').click();
 const confirmDialog=page.locator("#platform-dialog.workspace-confirm-dialog");
 await confirmDialog.waitFor();
 assert.ok(await confirmDialog.evaluate(el=>{const b=el.getBoundingClientRect();return Math.abs(b.x+b.width/2-innerWidth/2)<2 && Math.abs(b.y+b.height/2-innerHeight/2)<2;}));
 await page.keyboard.press("Escape");await confirmDialog.waitFor({state:"hidden"});
 const dialog=page.locator("#platform-dialog");
 const add=async(key,size,title,url)=>{
  await page.locator('[data-grid="add"]').click();
  await dialog.locator('[data-widget-key="'+(key==="damedast.gregorian-calendar" ? "damedast.calendar" : key)+'"]').click();
  if(key==="damedast.gregorian-calendar")await dialog.locator('[data-calendar-choice="gregory"]').click();
  if(size)await dialog.locator('[data-widget-size="'+size+'"]').click();
  if(["damedast.bookmark","damedast.stopwatch","damedast.timer"].includes(key))assert.equal(await dialog.locator(".widget-size-options").count(),0);
  if(title)await dialog.locator('[name="title"]').fill(title);
  if(url)await dialog.locator('[name="url"]').fill(url);
  assert.equal(await dialog.locator('.widget-create-form input[type="number"]').count(),0);
  await dialog.locator('.widget-create-form [type="submit"]').click();await dialog.waitFor({state:"hidden"});
 };
 await page.locator('[data-grid="add"]').click();
 await dialog.locator('[data-widget-key="damedast.calendar"]').click();
 await dialog.locator('[data-calendar-choice="gregory"]').click();
 assert.equal(await dialog.locator('[data-widget-size="3x3"]').getAttribute("aria-pressed"),"true");
 await dialog.locator('[data-widget-size="4x4"]').click();
 const previewBounds=await dialog.locator(".widget-preview").boundingBox(),cardBounds=await dialog.locator(".widget-preview-card").boundingBox();
 assert.ok(cardBounds.x>=previewBounds.x && cardBounds.x+cardBounds.width<=previewBounds.x+previewBounds.width && cardBounds.y>=previewBounds.y && cardBounds.y+cardBounds.height<=previewBounds.y+previewBounds.height);
 await screenshot("WIDGET_PICKER_DESKTOP");
 await dialog.locator('.widget-create-form [type="submit"]').click();await dialog.waitFor({state:"hidden"});
 const gregorian=page.locator('.product-grid [data-widget-type="damedast.gregorian-calendar"]');
 await gregorian.waitFor();
 assert.equal(await gregorian.evaluate(el=>el.style.getPropertyValue("--widget-width")),"4");
 assert.equal(await gregorian.evaluate(el=>el.style.getPropertyValue("--widget-height")),"4");
 await done();
 const persianBefore=await calendar.locator("[data-desk-calendar]").getAttribute("data-desk-calendar");
 await gregorian.locator('[data-desk-month="-1"]').click();
 assert.equal(await gregorian.locator('[data-desk-month="today"]').count(),1);
 assert.equal(await calendar.locator("[data-desk-calendar]").getAttribute("data-desk-calendar"),persianBefore);
 await gregorian.locator('[data-desk-month="today"]').click();
 assert.equal(await gregorian.locator('[data-desk-month="today"]').count(),0);
 await edit();
 await page.locator('[data-grid="add"]').click();
 await dialog.locator('[data-widget-key="damedast.bookmark"]').click();
 assert.equal(await dialog.locator("[data-saved-bookmark]").count(),0);
 assert.ok(await dialog.locator("[data-bookmark-choice]").count()>=8);
 await dialog.locator("[data-widget-search]").focus();
 assert.equal(await dialog.locator("[data-widget-search]").evaluate(el=>getComputedStyle(el).outlineStyle),"none");
 assert.equal(await dialog.locator(".widget-library-search").evaluate(el=>getComputedStyle(el).outlineStyle),"solid");
 await dialog.locator("[data-bookmark-choice]").first().click();
 assert.equal(await dialog.locator('[name="url"]').inputValue(),"https://web.telegram.org/");
 assert.equal(await dialog.locator(".widget-preview img").count(),1);
 await screenshot("BOOKMARK_PRESET_BLOCKS");
 await page.keyboard.press("Escape");await dialog.waitFor({state:"hidden"});
 await add("damedast.bookmark",null,"First bookmark","https://example.com");
 await add("damedast.bookmark",null,"Second bookmark","https://example.org");
 const first=page.locator('.product-grid [data-instance]').filter({has:page.locator('.workspace-bookmark[href="https://example.com/"]')});
 const second=page.locator('.product-grid [data-instance]').filter({has:page.locator('.workspace-bookmark[href="https://example.org/"]')});
 const firstId=await first.getAttribute("data-instance"),secondId=await second.getAttribute("data-instance");
 const pos=async locator=>locator.evaluate(el=>({x:Number(el.style.getPropertyValue("--widget-x")),y:Number(el.style.getPropertyValue("--widget-y")),w:Number(el.style.getPropertyValue("--widget-width")),h:Number(el.style.getPropertyValue("--widget-height"))}));
 const beforeFirst=await pos(first),beforeSecond=await pos(second);
 const from=await first.boundingBox(),to=await second.boundingBox();
 await page.mouse.move(from.x+from.width/2,from.y+from.height/2);await page.mouse.down();
 await page.mouse.move(to.x+to.width/2,to.y+to.height/2,{steps:8});
 assert.notDeepEqual(await pos(second),beforeSecond,"neighbour should move in live preview");
 await page.mouse.up();
 await page.waitForFunction(({id,x,y})=>{const el=document.querySelector('[data-instance="'+id+'"]');return el && Number(el.style.getPropertyValue("--widget-x"))===x && Number(el.style.getPropertyValue("--widget-y"))===y;},{id:firstId,x:beforeSecond.x,y:beforeSecond.y});
 const savedFirst=await pos(first),savedSecond=await pos(second);
 assert.equal(savedFirst.w,1);assert.equal(savedFirst.h,1);
 await page.reload();await first.waitFor();
 assert.deepEqual(await pos(first),savedFirst);assert.deepEqual(await pos(second),savedSecond);
 await edit();
 const originalStyles=await page.locator(".product-grid [data-instance]").evaluateAll(nodes=>Object.fromEntries(nodes.map(el=>[el.dataset.instance,el.getAttribute("style")])));
 const a=await first.boundingBox(),b=await second.boundingBox();
 await page.mouse.move(a.x+a.width/2,a.y+a.height/2);await page.mouse.down();await page.mouse.move(b.x+b.width/2,b.y+b.height/2,{steps:8});
 await page.keyboard.press("Escape");await page.mouse.up();
 assert.deepEqual(await page.locator(".product-grid [data-instance]").evaluateAll(nodes=>Object.fromEntries(nodes.map(el=>[el.dataset.instance,el.getAttribute("style")]))),originalStyles);
 await second.locator('[data-grid="remove"]').click();await second.waitFor({state:"detached"});
 await done();
 await avatar.click();await accountMenu.locator('[data-account-menu="settings"]').click();await page.locator("#workspace-settings-dialog").waitFor();await page.keyboard.press("Escape");
 await page.locator("#workspace-settings-dialog").waitFor({state:"hidden"});
 // Added desktop columns are usable, persistent and projected without destructive resize writes.
 await page.setViewportSize({width:2560,height:1080});await geometry();await edit();await geometry();
 const farTarget=await page.locator(".product-grid").evaluate(grid=>{
  const style=getComputedStyle(grid),box=grid.getBoundingClientRect(),cols=style.gridTemplateColumns.split(/\s+/).length,
    cell=parseFloat(style.gridTemplateColumns),gap=parseFloat(style.columnGap),rtl=style.direction==="rtl";
  return {col:cols-1,x:rtl ? box.right-(cols-1)*(cell+gap)-cell/2 : box.left+(cols-1)*(cell+gap)+cell/2,y:box.top+9*(cell+gap)+cell/2};
 });
 assert.ok(farTarget.col>14);
 const wideFrom=await first.boundingBox();
 await page.mouse.move(wideFrom.x+wideFrom.width/2,wideFrom.y+wideFrom.height/2);await page.mouse.down();
 await page.mouse.move(farTarget.x,farTarget.y,{steps:10});await page.mouse.up();
 await page.waitForFunction(({id,x})=>Number(document.querySelector('[data-instance="'+id+'"]').style.getPropertyValue("--widget-x"))===x,{id:firstId,x:farTarget.col});
 await done();await page.reload();await first.waitFor();await geometry();
 assert.equal((await pos(first)).x,farTarget.col);
 await page.setViewportSize({width:390,height:844});await geometry();
 assert.ok(await page.evaluate(({id,x})=>Object.keys(localStorage).filter(key=>key.startsWith("damedast:workspace:") && key.endsWith(":damedast")).some(key=>JSON.parse(localStorage.getItem(key)).widgets.some(item=>item.id===id && item.positionX===x)),{id:firstId,x:farTarget.col}));
 await page.setViewportSize({width:2560,height:1080});await geometry();
 assert.equal((await pos(first)).x,farTarget.col);
 await screenshot("FULL_WIDTH_SQUARE_WORKSPACE");
 await page.setViewportSize({width:1440,height:900});await geometry();
 // Verify both themes use the new neutral palette and rounded cards.
 for(const theme of ["light","dark"]) {
  await page.locator("html").evaluate((el,value)=>el.dataset.theme=value,theme);
  assert.equal(await calendar.evaluate(el=>getComputedStyle(el).borderRadius),"24px");
  const shortcut=page.locator('.desk-service-grid a').first();
  await shortcut.evaluate(async el=>{
   getComputedStyle(el).backgroundColor;
   await Promise.all(el.getAnimations().map(animation=>animation.finished.catch(()=>{})));
  });
  const appearance=await shortcut.evaluate(el=>{
   const style=getComputedStyle(el),bg=style.backgroundColor.match(/[\d.]+/g).map(Number),fg=style.color.match(/[\d.]+/g).map(Number);
   return {bg,fg};
  });
  if(theme==="dark") {
   assert.ok(appearance.bg[3]<.5 || appearance.bg.slice(0,3).every(value=>value<100),JSON.stringify(appearance));
   assert.ok(appearance.fg.slice(0,3).every(value=>value>200),JSON.stringify(appearance));
  } else {
   assert.ok(appearance.bg.slice(0,3).every(value=>value>200),JSON.stringify(appearance));
   assert.ok(appearance.fg.slice(0,3).every(value=>value<100),JSON.stringify(appearance));
  }
  await screenshot("WIDGET_THEME_"+theme.toUpperCase());
 }
 await page.setViewportSize({width:390,height:844});await edit();
 await page.locator('[data-grid="add"]').click();await dialog.locator('[data-widget-key="damedast.bookmark"]').click();
 await dialog.locator('[name="url"]').fill("https://example.net");
 await screenshot("WIDGET_PICKER_MOBILE");
 assert.ok(await dialog.evaluate(el=>{const b=el.getBoundingClientRect();return b.left>=0 && b.right<=innerWidth && b.top>=0 && b.bottom<=innerHeight;}));
 await page.keyboard.press("Escape");await done();
 await page.setViewportSize({width:1440,height:900});
 await edit();
 await add("damedast.stopwatch",null);
 await add("damedast.timer",null);
 await done();
 const watchCard=page.locator('.product-grid [data-widget-type="damedast.stopwatch"]'),timerCard=page.locator('.product-grid [data-widget-type="damedast.timer"]');
 for(const card of [watchCard,timerCard])assert.deepEqual(await pos(card),{...(await pos(card)),w:2,h:2});
 assert.equal(await watchCard.locator("[data-countdown]").count(),0);
 assert.equal(await timerCard.locator("[data-stopwatch]").count(),0);
 for(const card of [watchCard,timerCard]){
  assert.ok(await card.evaluate(card=>{
   const box=card.getBoundingClientRect();
   return [...card.querySelectorAll("output,input,[data-clock-action]")].every(el=>{
    const b=el.getBoundingClientRect();
    return b.top>=box.top && b.bottom<=box.bottom && b.left>=box.left && b.right<=box.right &&
      (el.tagName!=="OUTPUT" || b.height>=parseFloat(getComputedStyle(el).lineHeight)-1);
   });
  }),"Compact clock digits and controls must fit inside the 2-by-2 card");
 }
 await watchCard.locator('[data-clock-action="watch-start"]').click();
 await timerCard.locator("[data-clock-minutes]").fill("0");
 await timerCard.locator("[data-clock-seconds]").fill("30");
 await timerCard.locator('[data-clock-action="timer-start"]').click();
 assert.equal(await watchCard.locator('[data-clock-action="watch-start"]').isDisabled(),true);
 assert.equal(await timerCard.locator('[data-clock-action="timer-start"]').isDisabled(),true);
 await watchCard.locator('[data-clock-action="watch-pause"]').click();
 assert.equal(await timerCard.locator('[data-clock-action="timer-start"]').isDisabled(),true);
 await page.reload();await timerCard.waitFor();
 assert.equal(await timerCard.locator('[data-clock-action="timer-start"]').isDisabled(),true);
 await timerCard.locator('[data-clock-action="timer-pause"]').click();
 await screenshot("INDEPENDENT_CLOCK_WIDGETS");
 for(const hash of ["bookmarks","workbench"]) {
  await page.goto(root+"/#"+hash);await page.locator(".product-widget").first().waitFor();
  assert.equal(await page.locator("body").getAttribute("data-platform-page"),"workspace");
 }

 await page.goto(root+"/dastpor");await page.locator(".product-widget").first().waitFor();
 await page.locator('.workspace-dock [data-platform="add-widget"]').click();
 const chartDialog=page.locator("#platform-dialog.widget-manager-dialog");
 await chartDialog.locator('[data-widget-key="dastpor.year-income"]').click();
 assert.equal(await chartDialog.locator("[data-chart-choice] svg").count(),5);
 for(const type of ["line","horizontal","area","bar","pie"]){
  await chartDialog.locator('[data-chart-choice="'+type+'"]').click();
  assert.equal(await chartDialog.locator('[data-chart-choice="'+type+'"]').getAttribute("aria-pressed"),"true");
  assert.equal(await chartDialog.locator(".finance-chart").getAttribute("data-chart-type"),type);
 }
 const financeShots=[["year-income","bar","FINANCE_INCOME_COLUMNS"],["year-expenses","line","FINANCE_EXPENSES_LINE"],["year-balance","area","FINANCE_BALANCE_AREA"],["category-expenses","horizontal","FINANCE_CATEGORIES_BARS"]];
 for(const [key,type,tag] of financeShots){
  await chartDialog.locator('[data-widget-key="dastpor.'+key+'"]').click();
  await chartDialog.locator('[data-chart-choice="'+type+'"]').click();
  if(process.env.DAMEDAST_CI_SCREENSHOTS)console.log(tag+":"+(await chartDialog.screenshot({type:"jpeg",quality:85})).toString("base64"));
 }
 await chartDialog.locator('[data-widget-key="dastpor.year-income"]').click();
 await chartDialog.locator('[data-chart-choice="area"]').click();
 await chartDialog.locator('[data-chart-choice="pie"]').click();
 await screenshot("FINANCE_PIE_PICKER");
 await screenshot("FINANCE_CHART_PICKER");
 await chartDialog.locator('.widget-create-form [type="submit"]').click();await chartDialog.waitFor({state:"hidden"});
 const yearCard=page.locator('.product-grid [data-widget-type="dastpor.year-income"]');
 await yearCard.waitFor();
 await page.reload();await yearCard.waitFor();
 if(!await yearCard.locator(".finance-chart").count())await page.locator('.workspace-view-controls [data-product-action="privacy"]').click();
 await yearCard.locator(".finance-chart").waitFor();
 assert.equal(await yearCard.locator(".finance-chart").getAttribute("data-chart-type"),"pie");
 await page.goto(root+"/sarosamoon");await page.locator(".product-widget").first().waitFor();
 const tasks=page.locator('[data-widget-type="sarosamoon.tasks"]');
 await tasks.locator('[data-panel-tab="notes"]').click();
 await tasks.locator("[data-note-draft]").fill("Private draft");
 await tasks.locator('[data-desk-action="notes-privacy"]').click();
 assert.equal(await tasks.locator("[data-note-draft]").count(),0);
 assert.deepEqual(errors,[]);
 console.log("Adaptive full-width board, neutral themes, add-time presets, whole-card reflow and rollback, persistence, mobile picker, calendars and privacy passed.");
}finally{await browser.close();}
