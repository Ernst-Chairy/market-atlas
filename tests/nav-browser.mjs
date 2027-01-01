import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const base=process.env.SITE_URL||'http://127.0.0.1:8000/';
const transparent=(p)=>p.locator('.market-nav').evaluate(e=>{const s=getComputedStyle(e);return s.backgroundColor==='rgba(0, 0, 0, 0)' && s.backgroundImage==='none' && s.borderBottomWidth==='0px' && s.boxShadow==='none' && s.backdropFilter==='none' && s.filter==='none'});
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']}: {})});
try{
 const p=await browser.newPage({viewport:{width:1440,height:960},reducedMotion:'reduce'}), errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 const routes=['','flows/','bonds/','curves/','futures/','equities/','cross-border/','portfolio/','options/','methodology/'];
 for(const locale of ['en','zh'])for(const route of routes){
  const url=new URL((locale==='zh'?'zh/':'')+route,base).href;
  await p.goto(url);await p.evaluate(()=>document.fonts.ready);
  assert.equal(await p.locator('.market-nav').count(),1);
  assert.equal(await transparent(p),true,`initial ${locale} ${route}`);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  const label=p.locator('.market-nav nav a[data-zh]').first();
  const font=await label.evaluate(e=>({family:getComputedStyle(e).fontFamily,size:getComputedStyle(e).fontSize,loaded:[...document.fonts].some(f=>f.status==='loaded'&&getComputedStyle(e).fontFamily.includes(f.family.replaceAll('"','')))}));
  assert.match(font.family,locale==='zh'?/Market Navigation Brush/:/Market Navigation Tangerine/);assert.equal(font.loaded,true);assert.equal(font.size,locale==='zh'?'25px':'30px');
  const current=p.locator('.market-nav nav [aria-current=page]');
  const expected=['','flows/','bonds/','methodology/'].includes(route)?1:0;
  assert.equal(await current.count(),expected);
  if(expected){const href=await current.first().getAttribute('href');assert.ok((route===''&&href==='#main')||(href==='../'+route));}
  if(route===''||route==='curves/'||route==='flows/')await p.screenshot({path:`test-results/nav-${locale}-${route.replace('/','')||'home'}-desktop.png`});
  await p.evaluate(()=>scrollTo(0,500));await p.waitForFunction(()=>document.querySelector('.market-nav').classList.contains('nav-scrolled'));
  assert.equal(await transparent(p),true,`scrolled ${locale} ${route}`);
  if(route===''||route==='curves/'||route==='flows/')await p.screenshot({path:`test-results/nav-${locale}-${route.replace('/','')||'home'}-desktop-scrolled.png`});
 }
 for(const width of [320,390,820])for(const locale of ['en','zh']){
  await p.setViewportSize({width,height:844});
  for(const route of routes){await p.goto(new URL((locale==='zh'?'zh/':'')+route,base).href);await p.evaluate(()=>document.fonts.ready);assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,`${width} ${locale} ${route}`);
   assert.equal(await transparent(p),true,`initial ${width} ${locale} ${route}`);
   await p.evaluate(()=>scrollTo(0,500));await p.waitForFunction(()=>document.querySelector('.market-nav').classList.contains('nav-scrolled'));assert.equal(await transparent(p),true,`scrolled ${width} ${locale} ${route}`);
   if(width===390&&(route===''||route==='flows/'))await p.screenshot({path:`test-results/nav-${locale}-${route.replace('/','')||'home'}-mobile.png`});
  }
 }
 await p.setViewportSize({width:390,height:844});await p.goto(new URL('zh/',base).href);await p.locator('#menu-toggle').click();assert.equal(await p.locator('#nav').isVisible(),true);await p.locator('#nav details summary').first().click();assert.ok(await p.locator('#nav details').first().evaluate(e=>e.open));await p.screenshot({path:'test-results/nav-zh-home-mobile-menu.png'});await p.keyboard.press('Escape');assert.equal(await p.locator('#menu-toggle').getAttribute('aria-expanded'),'false');
 assert.deepEqual(errors,[]);console.log('PASS 20 native desktop routes: exact loaded bilingual fonts, correct active links, fully transparent closed mast before and after scroll; 60 mobile/tablet routes no overflow; original menu/dropdown Escape');
}finally{await browser.close()}
