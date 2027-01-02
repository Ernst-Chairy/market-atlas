import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {maturities,dates,observation,compare} from '../docs/assets/real-yield.mjs';
import {bp,pct} from '../docs/assets/curves.mjs';
const keys=['nominal','real','proxy'];
export async function verifyRealYieldAnatomy(browser,base){
 await mkdir('test-results',{recursive:true});
 for(const width of [320,390,820,1440])for(const lang of ['en','zh']){
  const p=await browser.newPage({viewport:{width,height:844},reducedMotion:'reduce'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(new URL((lang==='zh'?'zh/':'')+'curves/#real-yield-study',base).href);
  await p.evaluate(()=>document.fonts.ready);
  assert.equal(await p.locator('#curve-motion').getAttribute('aria-pressed'),'true');
  assert.equal(await p.locator('#yield-atmosphere').evaluate(e=>e.animationsPaused()),true);
  assert.equal(await p.locator('.market-nav').evaluate(e=>getComputedStyle(e).backgroundColor),'rgba(0, 0, 0, 0)');
  async function inspect(a,b,m,window,view){
   const r=compare(a,b,m),visible=keys.filter(k=>view==='all'||(view==='proxy'?k==='proxy':k!=='proxy'));
   const val=(k,v)=>k==='proxy'?(v/100).toFixed(2):pct(v);
   for(const k of keys){
    assert.ok((await p.locator('#real-'+k).textContent()).startsWith(val(k,r.first[k])));
    assert.ok((await p.locator('#real-'+k+'-b').textContent()).startsWith(val(k,r.second[k])));
    assert.ok((await p.locator('#real-'+k+'-delta').textContent()).endsWith(bp(r.delta[k])));
   }
   assert.deepEqual(await p.locator('#real-rows tr').evaluateAll(es=>es.map(e=>[Number(e.dataset.maturity),...[...e.querySelectorAll('.real-maturity-value')].map(c=>c.textContent)])),maturities.map(m=>[m,...keys.flatMap(k=>[val(k,observation(a,m)[k]),val(k,observation(b,m)[k])])]));
   assert.equal(await p.locator('#real-rows tr[data-selected=true]').getAttribute('data-maturity'),String(m));
   const all=window==='all'?dates:dates.filter(d=>d>=(a<b?a:b)&&d<=(a>b?a:b));
   assert.ok((await p.locator('#real-chart-coverage').textContent()).includes('· '+all.length+' '));
   assert.deepEqual(await p.locator('#real-chart path[data-series]').evaluateAll(es=>es.map(e=>e.dataset.series)),visible);
   const commands=await p.locator('#real-chart path[data-series]').evaluateAll(es=>es.map(e=>e.getAttribute('d').match(/[ML]/g).length));
   assert.ok(commands.every(n=>n===all.length));
   assert.equal(await p.locator('#real-chart path[data-yield-gap]').count(),view!=='proxy'&&all.length>1?1:0);
   assert.equal(await p.locator('#real-chart [data-marker=A]').count(),visible.length);
   assert.equal(await p.locator('#real-chart [data-marker=B]').count(),visible.length);
   assert.equal(await p.locator('#real-chart [data-axis=proxy]').count()>0,view==='all');
   const ticks=await p.locator('#real-chart text').evaluateAll(es=>es.map(e=>e.textContent));
   assert.equal(ticks.some(t=>t.endsWith('%')),view!=='proxy');
   assert.equal(ticks.some(t=>t.endsWith(' pp')),view!=='yields');
   assert.equal(await p.locator('#real-chart').evaluate(e=>[...e.querySelectorAll('text')].every(t=>{const r=t.getBBox(),v=e.viewBox.baseVal;return r.x>=-.1&&r.x+r.width<=v.width+.1&&r.y>=-.1&&r.y+r.height<=v.height+.1})),true);
   assert.equal(await p.locator('.real-table-wrap').evaluate(e=>e.scrollWidth<=e.clientWidth+1),true);
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
  }
  await inspect(dates.at(-1),dates[0],10,'all','all');
  const screenshots=async(entries)=>{if([390,1440].includes(width))for(const [name,id] of entries){await p.locator(id).evaluate(e=>window.scrollBy(0,e.getBoundingClientRect().top-130));await p.waitForTimeout(150);await p.screenshot({path:'test-results/real-yield-anatomy-'+name+'-'+lang+'-'+width+'.png'})}};
  await screenshots([['entry','#real-yield-study'],['chart','#real-chart'],['matrix','.real-table-wrap']]);
  // Reversed short range, no synthetic dates. Pick tenor directly from the matrix.
  await p.selectOption('#real-date-a',dates[10]);await p.selectOption('#real-date-b',dates[20]);
  await p.locator('#real-rows button[data-maturity="5"]').click();
  assert.equal(await p.locator('#real-tenor').inputValue(),'5');
  assert.equal(await p.locator('#real-rows button[data-maturity="5"]').getAttribute('aria-pressed'),'true');
  assert.equal(await p.locator('#real-rows button[data-maturity="5"]').evaluate(e=>e===document.activeElement),true);
  await p.selectOption('#real-chart-window','between');await inspect(dates[10],dates[20],5,'between','all');
  await p.selectOption('#real-traces','proxy');await inspect(dates[10],dates[20],5,'between','proxy');
  await screenshots([['proxy','#real-chart']]);
  await p.selectOption('#real-traces','yields');await inspect(dates[10],dates[20],5,'between','yields');
  await p.selectOption('#real-date-b',dates[10]);await inspect(dates[10],dates[10],5,'between','yields');
  await p.click('#language');await inspect(dates[10],dates[10],5,'between','yields');
  await p.click('#real-reset');await inspect(dates.at(-1),dates[0],10,'all','all');
  assert.deepEqual(errors,[]);await p.close();
 }
 console.log('Yield anatomy: 8 bilingual responsive views, exact all-five A/B maturities and deltas, published-date inclusive windows including single day, separate % and pp axes and filtered views, markers, keyboard-focus maturity selection and uncropped matrix.');
}
