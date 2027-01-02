import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {quarterly,monthly} from '../docs/assets/fed-issuance-data.mjs';
const fmt=v=>(v/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
export async function verifyEquityRegister(browser,base){
 await mkdir('test-results',{recursive:true});
 for(const width of [320,390,820,1440])for(const lang of ['en','zh']){
  const p=await browser.newPage({viewport:{width,height:844},reducedMotion:'reduce'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(new URL((lang==='zh'?'zh/':'')+'equities/',base).href);
  await p.evaluate(()=>document.fonts.ready);await p.locator('.issuance-entry').click();
  await p.waitForURL(/#issuance-study$/);
  assert.match(await p.locator('.equity-orchard-paint').evaluate(e=>getComputedStyle(e).backgroundImage),/equity-orchard-(portrait|landscape)\.webp/);
  assert.equal(await p.locator('.equity-orchard-paint').evaluate(e=>getComputedStyle(e).animationPlayState),'paused');
  assert.equal(await p.locator('.market-nav').evaluate(e=>getComputedStyle(e).backgroundColor),'rgba(0, 0, 0, 0)');
  async function verify(rows,a,b,q){
   const x=rows.find(r=>r[0]===a),y=rows.find(r=>r[0]===b);
   assert.deepEqual(await p.locator('#issuance-focus output').allTextContents(),y.slice(1).map(fmt));
   assert.deepEqual(await p.locator('#issuance-rows tr').evaluateAll(es=>es.map(e=>[e.firstElementChild.textContent,...[...e.querySelectorAll('td>span:last-child')].map(c=>c.textContent)])),[...rows].reverse().map(r=>[r[0],...r.slice(1).map(fmt)]));
   assert.equal(await p.locator('#issuance-chart polyline').count(),q?5:2);
   assert.equal(await p.locator('#issuance-chart polyline').evaluateAll(es=>new Set(es.map(e=>e.getAttribute('stroke-dasharray'))).size),q?5:2);
   const values=await p.locator('.issuance-balance-page b').allTextContents();
   assert.deepEqual(values,[x,y].flatMap(r=>(q?r.slice(2,4):r.slice(1)).map(fmt)));
   const max=Math.max(...rows.flatMap(r=>q?r.slice(2,4):r.slice(1)));
   const expected=[x,y].flatMap(r=>(q?r.slice(2,4):r.slice(1)).map(v=>100*v/max));
   const actual=await p.locator('.issuance-bar i').evaluateAll(es=>es.map(e=>parseFloat(e.style.width)));
   actual.forEach((v,i)=>assert.ok(Math.abs(v-expected[i])<.001));
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
   if(width<=640)assert.equal(await p.locator('.issuance-ledger').evaluate(e=>e.scrollWidth<=e.clientWidth+1),true);
  }
  await verify(quarterly.filter(r=>r[0]>='2012'),'2025Q3','2026Q3',true);
  if([390,1440].includes(width)){
   for(const [name,id] of [['entry','#issuance-study'],['balance','#issuance-balance'],['chart','#issuance-chart'],['ledger','.issuance-ledger']]){
    await p.locator(id).evaluate(e=>window.scrollBy(0,e.getBoundingClientRect().top-130));await p.waitForTimeout(150);
    await p.screenshot({path:'test-results/equity-register-'+name+'-'+lang+'-'+width+'.png'});
   }
  }
  await p.selectOption('#issuance-range','all');await p.selectOption('#issuance-a','1996Q4');await verify(quarterly,'1996Q4','2026Q3',true);
  await p.selectOption('#issuance-frequency','monthly');await p.selectOption('#issuance-a',monthly[0][0]);await p.selectOption('#issuance-b','2026-06-30');
  await verify(monthly,monthly[0][0],'2026-06-30',false);
  await p.click('#language');await verify(monthly,monthly[0][0],'2026-06-30',false);
  assert.deepEqual(errors,[]);await p.close();
 }
 console.log('Equity register: 8 bilingual responsive cases, exact period records, common-scale balances, non-color chart patterns, source data, uncropped phone register and preserved orchard.');
}
