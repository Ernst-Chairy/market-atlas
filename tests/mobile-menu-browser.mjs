import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const base=process.env.SITE_URL||'http://127.0.0.1:8000/';
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']}: {})});
const clear=e=>{const s=getComputedStyle(e);return s.backgroundColor==='rgba(0, 0, 0, 0)'&&s.backgroundImage==='none'&&s.boxShadow==='none'&&s.backdropFilter==='none'&&s.filter==='none'&&s.borderBottomWidth==='0px'};
try{
 const page=await browser.newPage({reducedMotion:'reduce'}), errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 for(const width of [320,390,768])for(const locale of ['en','zh']){
  await page.setViewportSize({width,height:844});await page.goto(new URL(locale==='zh'?'zh/':'',base).href);await page.evaluate(()=>document.fonts.ready);
  const mast=page.locator('.market-nav'),nav=page.locator('#nav'),toggle=page.locator('#menu-toggle'),main=page.locator('#main');
  await page.waitForFunction(()=>document.querySelector('#nav').inert===true);
  const initial=await main.evaluate(e=>e.getBoundingClientRect().top+scrollY);
  assert.equal(await toggle.getAttribute('aria-expanded'),'false');assert.equal(await nav.isVisible(),false);
  await toggle.click();await page.waitForFunction(()=>document.querySelector('#nav').clientHeight>100&&!document.querySelector('#nav').inert);
  assert.equal(await toggle.getAttribute('aria-expanded'),'true');assert.equal(await mast.evaluate(clear),true);assert.equal(await nav.evaluate(clear),true);
  const expanded=await main.evaluate(e=>e.getBoundingClientRect().top+scrollY);
  assert.ok(expanded-initial>100,`${width} ${locale} page must reflow ${expanded-initial}`);
  assert.equal(await nav.evaluate(e=>getComputedStyle(e).position),'static');
  const lab=nav.locator('details').last();await lab.locator('summary').click();await page.waitForFunction(()=>document.querySelector('#nav details:last-of-type').open);
  const dropdown=lab.locator('.dropdown');await page.waitForFunction(()=>document.querySelector('#nav details:last-of-type .dropdown').getBoundingClientRect().height>100);
  assert.equal(await dropdown.evaluate(clear),true);assert.equal(await dropdown.locator('a').count(),6);
  await page.waitForFunction(old=>document.querySelector('#main').getBoundingClientRect().top+scrollY>old+50,expanded);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
  const link=dropdown.locator('a').first();await link.focus();await page.keyboard.press('Escape');await page.waitForFunction(()=>document.querySelector('#nav').inert&&document.querySelector('#nav').clientHeight===0);
  assert.equal(await toggle.getAttribute('aria-expanded'),'false');assert.equal(await toggle.evaluate(e=>document.activeElement===e),true);
  assert.ok(Math.abs(await main.evaluate(e=>e.getBoundingClientRect().top+scrollY)-initial)<1);
  if(width===390){await toggle.click();await page.waitForFunction(()=>document.querySelector('#nav').clientHeight>100);await page.screenshot({path:`test-results/mobile-menu-${locale}.png`});}
 }
 // Real-time motion is perceptible but does not block reduced-motion users.
 await page.emulateMedia({reducedMotion:'no-preference'});await page.setViewportSize({width:390,height:844});await page.goto(base);await page.evaluate(()=>document.fonts.ready);
 await page.locator('#menu-toggle').click();
 await page.waitForFunction(()=>{const n=document.querySelector('#nav');return n.clientHeight>0&&n.clientHeight<n.scrollHeight;});
 await page.waitForFunction(()=>{const n=document.querySelector('#nav');return n.clientHeight===n.scrollHeight;});
 await page.locator('#menu-toggle').click();await page.waitForFunction(()=>{const n=document.querySelector('#nav');return n.clientHeight>0&&n.clientHeight<n.scrollHeight;});
 await page.waitForFunction(()=>document.querySelector('#nav').clientHeight===0);
 await page.emulateMedia({reducedMotion:'reduce'});
 // All research pages retain their native visible link rows and transparent mast.
 for(const route of ['flows/','bonds/','curves/','futures/','equities/','cross-border/','portfolio/','options/','methodology/'])for(const locale of ['en','zh']){
  await page.setViewportSize({width:390,height:844});await page.goto(new URL((locale==='zh'?'zh/':'')+route,base).href);
  assert.equal(await page.locator('.market-nav').evaluate(clear),true);assert.equal(await page.locator('.market-nav nav a').count(),5);
  assert.equal(await page.locator('.market-nav nav a').last().isVisible(),true);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
 }
 await page.setViewportSize({width:1440,height:960});await page.goto(base);assert.equal(await page.locator('#nav').isVisible(),true);assert.equal(await page.locator('#menu-toggle').isVisible(),false);
 await page.locator('#nav details summary').first().click();assert.equal(await page.locator('#nav details').first().evaluate(e=>e.open),true);await page.keyboard.press('Escape');
 assert.deepEqual(errors,[]);console.log('PASS transparent in-flow mobile homepage menu at 320/390/768 in EN/ZH, nested disclosure reflows, close restores layout/focus, 18 research room link rows intact, desktop dropdown preserved.');
}finally{await browser.close()}
