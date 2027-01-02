import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {supplyRows,observation,series} from '../docs/assets/eia-supply.mjs';
const cols=['production','netImports','refinerInput','utilization'];
const fmt=(n,d=0)=>n===null?'—':n.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const signed=n=>n===null?'—':n>0?'+'+fmt(n):n<0?'−'+fmt(-n):'0';
export async function verifySupplyRoutes(browser,base){
 await mkdir('test-results',{recursive:true});
 for(const width of [320,390,820,1440])for(const lang of ['en','zh']){
  const p=await browser.newPage({viewport:{width,height:844},reducedMotion:'reduce'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(new URL((lang==='zh'?'zh/':'')+'futures/#eia-supply-study',base).href);
  await p.evaluate(()=>document.fonts.ready);
  assert.match(await p.locator('.futures-covenant-paint').evaluate(e=>getComputedStyle(e).backgroundImage),/futures-covenant-(portrait|landscape)\.webp/);
  assert.equal(await p.locator('.futures-covenant-paint').evaluate(e=>getComputedStyle(e).animationPlayState),'paused');
  assert.equal(await p.locator('.market-nav').evaluate(e=>getComputedStyle(e).backgroundColor),'rgba(0, 0, 0, 0)');
  async function inspect(index,mode,view){
   const r=observation(index),display=view==='all'?cols.slice(0,3):[view];
   for(const k of cols){
    assert.equal(await p.locator('#supply-'+k).textContent(),fmt(r[k],k==='utilization'?1:0)+(k==='utilization'?'%':''));
    const avg=r.average4?.[k]??null;
    assert.equal(await p.locator('#supply-avg-'+k).textContent(),avg===null?'—':fmt(avg,k==='utilization'?3:2)+(k==='utilization'?'%':''));
   }
   assert.equal(await p.locator('#supply-partial').textContent(),signed(r.partialGap));
   assert.equal(await p.locator('#supply-stock').textContent(),signed(r.totalStockChange));
   assert.equal(await p.locator('#supply-prev').isDisabled(),index===0);
   assert.equal(await p.locator('#supply-next').isDisabled(),index===supplyRows.length-1);
   assert.match(await p.locator('#supply-observation-status').textContent(),new RegExp(r.date));
   assert.equal(await p.locator('#eia-supply-study').getAttribute('data-chart-mode'),mode);
   const values=[r.production,r.production+r.netImports,r.refinerInput],scale=Math.max(...values);
   assert.equal(Number(await p.locator('#supply-balance').getAttribute('data-scale')),scale);
   assert.deepEqual(await p.locator('#supply-balance .supply-balance-row output').allTextContents(),values.map(v=>fmt(v)));
   const bars=await p.locator('#supply-balance .supply-balance-track i').evaluateAll(es=>es.map(e=>parseFloat(e.style.width)));
   bars.forEach((v,i)=>assert.ok(Math.abs(v-100*values[i]/scale)<.001));
   assert.equal(values[1]-values[2],r.partialGap);
   assert.equal(await p.locator('.supply-stock-card .supply-balance-track').count(),0);
   for(const [id,fields] of [['supply-volume-chart',display],['supply-util-chart',['utilization']]]){
    const chart=p.locator('#'+id);
    assert.deepEqual(await chart.locator('path[data-series]').evaluateAll(es=>es.map(e=>e.dataset.series)),fields);
    const commands=await chart.locator('path[data-series]').evaluateAll(es=>es.map(e=>(e.getAttribute('d').match(/[ML]/g)||[]).length));
    assert.deepEqual(commands,fields.map(k=>series(mode,k).filter(v=>v!==null).length));
    assert.equal(await chart.locator('circle[data-marker]').count(),mode==='avg4'&&r.average4===null?0:fields.length);
    assert.equal(await chart.evaluate(e=>[...e.querySelectorAll('text')].every(t=>{const r=t.getBBox(),v=e.viewBox.baseVal;return r.x>=-.1&&r.x+r.width<=v.width+.1&&r.y>=-.1&&r.y+r.height<=v.height+.1})),true);
   }
   assert.deepEqual(await p.locator('#eia-supply-study [data-supply-series]').evaluateAll(es=>es.filter(e=>!e.hidden).map(e=>e.dataset.supplySeries)),display);
   assert.equal(await p.locator('.supply-ledger').evaluate(e=>e.scrollWidth<=e.clientWidth+1),true);
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
  }
  const latest=supplyRows.length-1;await inspect(latest,'week','all');
  const screenshots=async(entries)=>{if([390,1440].includes(width))for(const [name,id] of entries){await p.locator(id).evaluate(e=>window.scrollBy(0,e.getBoundingClientRect().top-130));await p.waitForTimeout(150);await p.screenshot({path:'test-results/supply-routes-'+name+'-'+lang+'-'+width+'.png'})}};
  await screenshots([['entry','#eia-supply-study'],['ledger','.supply-ledger'],['charts','.supply-charts'],['balance','#supply-balance']]);
  await p.click('#supply-prev');await inspect(latest-1,'week','all');
  await p.click('#supply-next');await inspect(latest,'week','all');
  const negative=supplyRows.findIndex((_,i)=>observation(i).netImports<0);
  await p.selectOption('#supply-week',String(negative));await p.selectOption('#supply-volume-series','netImports');await inspect(negative,'week','netImports');
  assert.ok((await p.locator('#supply-balance .supply-balance-note').textContent()).includes(signed(observation(negative).netImports)));
  await screenshots([['negative','#supply-volume-chart'],['negative-balance','#supply-balance']]);
  await p.selectOption('#supply-mode','avg4');await inspect(negative,'avg4','netImports');
  await p.selectOption('#supply-week','0');await inspect(0,'avg4','netImports');
  await p.click('#supply-next');await inspect(1,'avg4','netImports');
  await p.click('#language');await inspect(1,'avg4','netImports');
  await p.click('#supply-reset');await inspect(latest,'week','all');
  assert.deepEqual(errors,[]);await p.close();
 }
 console.log('EIA crude routes: 8 bilingual responsive cases, exact weekly/four-week values and missing weeks, real adjacent reports and isolated signed series, same-unit partial bars and separate stock figure, preserved sail and source values.');
}
