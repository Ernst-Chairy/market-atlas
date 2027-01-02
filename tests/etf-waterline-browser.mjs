import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {groups,quarters,series,observation,compare,reconciliation} from '../docs/assets/fed-etf.mjs';
const bn=n=>(n/1000).toLocaleString('en-US',{minimumFractionDigits:3,maximumFractionDigits:3});
const signed=n=>(n>0?'+':n<0?'−':'')+bn(Math.abs(n));
const pct=n=>n.toFixed(2)+'%';
export async function verifyEtfWaterline(browser,base){
 await mkdir('test-results',{recursive:true});
 for(const width of [320,390,820,1440])for(const lang of ['en','zh']){
  const p=await browser.newPage({viewport:{width,height:844},reducedMotion:'reduce'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(new URL((lang==='zh'?'zh/':'')+'flows/#etf-study',base).href);
  await p.evaluate(()=>document.fonts.ready);
  await p.waitForFunction(()=>document.getElementById('etf-stock').textContent==='16,149.621');
  assert.match(await p.locator('.flow-river-paint').evaluate(e=>getComputedStyle(e).backgroundImage),/flow-river-(portrait|landscape)\.webp/);
  assert.equal(await p.locator('.flow-river-paint').evaluate(e=>getComputedStyle(e).animationPlayState),'paused');
  assert.equal(await p.locator('.market-nav').evaluate(e=>getComputedStyle(e).backgroundColor),'rgba(0, 0, 0, 0)');
  async function inspect(group,key,a,b,window){
   const r=compare(a,b,key);
   assert.deepEqual(await Promise.all(['stock','nsa','saar','share'].map(m=>p.locator('#etf-'+m).textContent())),[bn(r.A.stock),signed(r.A.nsa),signed(r.A.saar),pct(r.A.share)]);
   const keys=group==='assets'?['total','debt',...groups.assets]:['total',...groups.objectives];
   assert.deepEqual(await p.locator('#etf-rows tr').evaluateAll(es=>es.map(e=>[e.dataset.series,...[...e.querySelectorAll('.etf-value')].map(c=>c.textContent)])),keys.map(k=>{const x=compare(a,b,k);return [k,bn(x.A.stock),bn(x.B.stock),pct(x.A.share),signed(x.A.nsa),signed(x.B.nsa),signed(x.A.saar),signed(x.B.saar)]}));
   assert.equal(await p.locator('#etf-rows tr[data-selected=true]').getAttribute('data-series'),key);
   const shares=groups[group].map(k=>observation(a,k).share);
   assert.deepEqual(await p.locator('#etf-composition-legend strong').allTextContents(),shares.map(pct));
   const widths=await p.locator('.etf-component-track i').evaluateAll(es=>es.map(e=>parseFloat(e.style.width)));
   widths.forEach((w,i)=>assert.ok(Math.abs(w-shares[i])<.001));
   const data=series(key,window);
   for(const m of ['nsa','saar']){
    assert.deepEqual(await p.locator('#etf-'+m+'-chart rect[data-quarter]').evaluateAll(es=>es.map(e=>[e.dataset.quarter,e.dataset.sign])),data.map(r=>[r.quarter,r[m]<0?'negative':r[m]>0?'positive':'zero']));
    assert.equal(await p.locator('#etf-'+m+'-chart rect[data-sign=negative]').evaluateAll(es=>es.every(e=>e.getAttribute('fill').includes('etf-disposal'))),true);
   }
   for(const m of ['stock','nsa','saar']){
    const svg=p.locator('#etf-'+m+'-chart');
    assert.equal(await svg.locator('circle[data-marker=A]').count(),1);
    assert.equal(await svg.locator('path[data-marker=B]').count(),1);
    assert.equal(await svg.evaluate(e=>[...e.querySelectorAll('text')].every(t=>{const r=t.getBBox(),v=e.viewBox.baseVal;return r.x>=-.1&&r.x+r.width<=v.width+.1&&r.y>=-.1&&r.y+r.height<=v.height+.1})),true);
   }
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
   assert.equal(await p.locator('.etf-table-wrap').evaluate(e=>e.scrollWidth<=e.clientWidth+1),true);
  }
  await inspect('assets','total','2026:Q3','2022:Q1','recent');
  if([390,1440].includes(width))for(const [name,id] of [['entry','#etf-study'],['stock','#etf-stock-chart'],['tides','.etf-plots'],['composition','#etf-composition'],['register','.etf-table-wrap']]){
   await p.locator(id).evaluate(e=>window.scrollBy(0,e.getBoundingClientRect().top-130));await p.waitForTimeout(150);await p.screenshot({path:'test-results/etf-waterline-'+name+'-'+lang+'-'+width+'.png'});
  }
  await p.locator('#etf-composition-legend button[data-series=equities]').click();
  assert.equal(await p.locator('#etf-series').inputValue(),'equities');
  assert.equal(await p.locator('#etf-composition-legend button[data-series=equities]').getAttribute('aria-pressed'),'true');
  assert.equal(await p.locator('#etf-composition-legend button[data-series=equities]').evaluate(e=>e===document.activeElement),true);
  await inspect('assets','equities','2026:Q3','2022:Q1','recent');
  await p.selectOption('#etf-group','objectives');await p.locator('#etf-composition-legend button[data-series=commodity]').focus();await p.keyboard.press('Enter');
  await p.selectOption('#etf-date-a','2026:Q2');await inspect('objectives','commodity','2026:Q2','2022:Q1','recent');
  assert.ok(await p.locator('#etf-nsa-chart rect[data-sign=negative]').count());
  await p.selectOption('#etf-window','full');await inspect('objectives','commodity',quarters.at(-1),quarters[0],'full');
  await p.click('#language');await inspect('objectives','commodity',quarters.at(-1),quarters[0],'full');
  await p.click('#etf-reset');await inspect('assets','total','2026:Q3','2022:Q1','recent');
  assert.deepEqual(errors,[]);await p.close();
 }
 console.log('ETF waterlines: 8 bilingual responsive cases, all source balances/transactions, exact share tracks, mouse and keyboard series selection, negative hatching, A/B markers, uncropped register, preserved river.');
}
