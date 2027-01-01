import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const base=process.env.SITE_URL||'http://127.0.0.1:8000/';
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']}: {})});
try{
 const routes=['','flows/','bonds/','curves/','futures/','equities/','cross-border/','portfolio/','options/','methodology/'];
 const page=await browser.newPage({viewport:{width:1440,height:960},reducedMotion:'reduce'});
 await page.clock.setFixedTime(new Date('2032-07-01T12:00:00Z'));
 for(const locale of ['en','zh'])for(const route of routes){
  await page.goto(new URL((locale==='zh'?'zh/':'')+route,base).href);
  const line=page.locator('footer .site-copyright');
  await page.waitForFunction(()=>document.querySelector('footer [data-copyright-year]')?.textContent==='2032');
  assert.equal(await line.count(),1);assert.equal((await line.innerText()).replace(/\s+/g,' ').trim(),'© 2032 Isaac Cheney');
  assert.equal(await line.locator('time').getAttribute('datetime'),'2032');
  assert.match(await page.locator('footer').innerText(),locale==='zh'?/不构成投资建议/:/not investment advice/i);
 }
 await page.setViewportSize({width:390,height:844});
 for(const route of ['','zh/','curves/','zh/curves/']){
  await page.goto(new URL(route,base).href);
  await page.locator('footer').scrollIntoViewIfNeeded();
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
  assert.equal(await page.locator('footer .site-copyright').isVisible(),true);
 }
 console.log('PASS 20 native route footers, simulated 2032 year and all financial disclaimers; four mobile layouts.');
}finally{await browser.close()}
