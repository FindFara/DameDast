import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFileSync,existsSync,mkdirSync} from 'node:fs';
import {resolve,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from '@playwright/test';
import {companionCatalog} from '../../src/DameDast.Web/wwwroot/platform/shared/companion-presets.js';
const root=resolve(fileURLToPath(new URL('../../',import.meta.url))),web=resolve(root,'src/DameDast.Web/wwwroot');
const css=['/styles.css','/platform/shared/design-system.css','/platform/shared/glass-workspace.css','/platform/dastpor/dashboard.css','/platform/shared/module-navigation.css','/platform/shared/module-icons.css','/platform/sarosamoon/theme.css','/platform/shared/borderless-glass.css','/platform/shared/companion-workspace.css'];
const server=createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost');
 if(url.pathname==='/__companion-preview'){
  res.setHeader('Content-Type','text/html');res.end(`<!doctype html><html lang="fa" dir="rtl" data-palette="light-glass"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${css.map(path=>`<link rel="stylesheet" href="${path}">`).join('')}<style>.preview-label{position:fixed;bottom:14px;left:24px;font:10px var(--font-body);color:var(--muted);padding:4px 9px;border-radius:20px;background:var(--surface);z-index:100;}</style></head><body><div id="platform-shell"></div><main><div id="view"></div></main><dialog id="platform-dialog"></dialog><span class="preview-label">دادهٔ نمایشی</span><script type="module" src="/__companion-fixture.js"></script></body></html>`);return;
 }
 if(url.pathname==='/__companion-fixture.js'){res.setHeader('Content-Type','text/javascript');res.end(readFileSync(resolve(root,'tests/fixtures/companion-workspace.js')));return;}
 if(url.pathname==='/__companion-catalog'){
  const key=url.searchParams.get('product'),module={dastpor:'DastPor',sarosamoon:'SarOSamoon',sarzaboon:'SarZaboon'}[key];
  const source=readFileSync(resolve(root,`src/Modules/DameDast.Modules.${module}/Widgets/${module}Widgets.cs`),'utf8');
  const widgets=[...source.matchAll(/Define\("([^"]+)",\s*"([^"]+)",\s*"([^"]+)"?,\s*"([^"]+)"(?:,\s*width:\s*(\d+))?(?:,\s*height:\s*(\d+))?\)/g)].map(([,name,displayName,description,icon,width='4',height='2'])=>({key:key+'.'+name,moduleKey:key,displayName,description,icon,defaultSize:{width:+width,height:+height},minimumSize:{width:3,height:2},maximumSize:{width:15,height:10}}));
  res.setHeader('Content-Type','application/json');res.end(JSON.stringify(companionCatalog({definition:{key},widgets,defaults:[]}).widgets));return;
 }
 const path=resolve(web,'.'+decodeURIComponent(url.pathname));
 if(!path.startsWith(web+'/')||!existsSync(path)){res.writeHead(404);res.end();return;}
 res.setHeader('Content-Type',({'.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.woff':'font/woff','.woff2':'font/woff2','.webp':'image/webp','.svg':'image/svg+xml'})[extname(path)]||'application/octet-stream');res.end(readFileSync(path));
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const address='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true,executablePath:process.env.DAMEDAST_CHROMIUM||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try {
 const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1,locale:'fa-IR'}),errors=[];
 page.on('pageerror',error=>errors.push(error.message));page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});page.on('requestfailed',request=>errors.push(request.url()+' '+request.failure()?.errorText));page.on('response',response=>{if(response.status()>=400)errors.push(response.status()+' '+response.url());});
 const out=process.env.DAMEDAST_SCREENSHOTS;
 if(out)mkdirSync(out,{recursive:true});
 for(const product of ['dastpor','sarosamoon','sarzaboon']){
  await page.goto(address+'/__companion-preview?product='+product);await page.waitForSelector('html[data-ready="true"]',{state:'attached',timeout:6000}).catch(async error=>{throw Error(error.message+'\n'+JSON.stringify(errors));});await page.evaluate(()=>document.fonts.ready);await page.locator('img').evaluateAll(images=>Promise.all(images.map(image=>image.decode().catch(()=>{}))));
  assert.equal(await page.locator('.product-widget').count(),6,product);
  const layout=await page.locator('.product-widget').evaluateAll(nodes=>nodes.map(node=>{const r=node.getBoundingClientRect();return {key:node.dataset.widgetType,x:r.x,y:r.y,right:r.right,bottom:r.bottom};}));
  assert.ok(layout.every(item=>item.x>=0 && item.right<=1441 && item.y>=0 && item.bottom<=900),JSON.stringify(layout));
  if(out)await page.screenshot({path:resolve(out,product+'-workspace.png'),fullPage:false});
  console.log(product+': six visible cards, within viewport bounds');
 }
 for(const viewport of [{width:1280,height:720},{width:1920,height:1080},{width:390,height:844}]) {
  await page.setViewportSize(viewport);
  for(const product of ['dastpor','sarosamoon','sarzaboon'])for(const empty of [false,true]) {
   await page.goto(address+'/__companion-preview?product='+product+(empty?'&empty':''));await page.waitForSelector('html[data-ready="true"]',{state:'attached'});
   assert.equal(await page.locator('.product-widget').count(),6);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'horizontal overflow '+product);const horizontal=await page.locator('.product-widget').evaluateAll(nodes=>nodes.every(node=>{const rect=node.getBoundingClientRect();return rect.left>=-1 && rect.right<=innerWidth+1;}));assert.ok(horizontal,'card overflow '+product);
   if(viewport.width>=900){const bounds=await page.locator('.product-widget').evaluateAll(nodes=>nodes.map(node=>node.getBoundingClientRect().bottom));assert.ok(bounds.every(bottom=>bottom<=viewport.height+1),'clipped '+product);}
   const light=await page.evaluate(()=>getComputedStyle(document.body).color);await page.evaluate(()=>document.documentElement.dataset.palette='dark-glass');assert.notEqual(await page.evaluate(()=>getComputedStyle(document.body).color),light,'theme colors '+product);
   assert.ok(await page.locator('.companion-empty,.companion-money,.companion-summary,.desk-task-panel').count()>0);
  }
 }
 assert.deepEqual(errors,[]);
 console.log('Three companion workspaces rendered without page errors or clipped cards.');
} finally {await browser.close();await new Promise(resolve=>server.close(resolve));}
