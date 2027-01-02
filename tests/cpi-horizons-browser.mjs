import assert from 'node:assert/strict';
import {rows,comparison} from '../docs/assets/cpi.mjs';
const missing=['2025-10','2026-10','2026-12'];
const f=(v,unit='%')=>v===null?'—':Number(v).toFixed(2)+unit;
export async function verifyCpiHorizons(browser,base){
 for(const width of [320,390,820,1440])for(const locale of ['en','zh']){
  const p=await browser.newPage({viewport:{width,height:844},reducedMotion:'reduce'}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(new URL((locale==='zh'?'zh/':'')+'curves/#cpi-study',base).href);
  await p.waitForFunction(()=>document.querySelector('#cpi-month').options.length===60);
  await p.evaluate(()=>document.fonts.ready);
  const val=id=>p.locator('#'+id).textContent();
  async function inspect(month,tenor){
   const r=comparison(month,tenor),isZh=(await p.locator('html').getAttribute('lang')).startsWith('zh');
   assert.equal(await val('cpi-period'),month);assert.equal(await val('cpi-current-month'),month);assert.equal(await val('cpi-prior-month'),(Number(month.slice(0,4))-1)+month.slice(4));
   assert.equal(await p.locator('#cpi-status').getAttribute('data-status'),r.cpi_status);
   assert.equal(await val('cpi-h'),f(r.headline_yoy_pct));assert.equal(await val('cpi-c'),f(r.core_yoy_pct));assert.equal(await val('cpi-p'),f(r.proxyPct,isZh?' 个百分点':' pp'));
   for(const [k,col] of [['h-index','headline_index'],['h-prior','headline_prior'],['c-index','core_index'],['c-prior','core_prior']])assert.equal(await val('cpi-'+k),r[col]??'—');
   assert.equal(await val('cpi-treasury-date'),r.treasury_date);assert.equal(await p.locator('#cpi-treasury-date').getAttribute('datetime'),r.treasury_date);
   assert.ok((await val('cpi-gap-result')).includes(month));assert.ok((await val('cpi-gap-result')).includes(f(r.proxyPct,isZh?' 个百分点':' pp')));
   assert.equal(await p.locator('[data-gap-month][aria-pressed=true]').count(),missing.includes(month)?1:0);
   if(missing.includes(month))assert.equal(await p.locator('[data-gap-month][aria-pressed=true]').getAttribute('data-gap-month'),month);
   const chart=await p.locator('#cpi-chart').evaluate(svg=>{
    const q=s=>[...svg.querySelectorAll(s)],attrs=(selector,key)=>q(selector).map(e=>e.getAttribute(key));
    const v=svg.viewBox.baseVal;
    return {lanes:attrs('[data-lane]','data-lane'),x:attrs('[data-selected]','x1'),gap:attrs('[data-gap]','data-gap'),axes:{cpi:q('[data-axis=cpi]').map(e=>e.textContent),proxy:q('[data-axis=proxy]').map(e=>e.textContent)},series:attrs('path[data-series]','data-series'),paths:attrs('path[data-series]','d'),markers:attrs('circle[data-marker]','data-marker'),fits:q('text').every(e=>{const b=e.getBBox();return b.x>=-.1&&b.x+b.width<=v.width+.1&&b.y>=-.1&&b.y+b.height<=v.height+.1}),width:v.width};
   });
   assert.deepEqual(chart.lanes,['cpi','proxy']);assert.equal(chart.x[0],chart.x[1]);assert.equal(chart.x.length,2);
   assert.deepEqual(chart.gap,missing);assert.ok(chart.axes.cpi.every(v=>v.endsWith('%')));assert.ok(chart.axes.proxy.every(v=>v.endsWith(' pp')));
   assert.deepEqual(chart.series,['headline','core','proxy']);assert.equal(chart.paths[0].match(/M/g).length,3);assert.equal(chart.paths[1].match(/M/g).length,3);assert.equal(chart.paths[2].match(/M/g).length,1);
   assert.deepEqual(chart.markers,r.cpi_status==='available'?['headline','core','proxy']:['proxy']);assert.equal(chart.fits,true);assert.equal(chart.width,width<=680?360:720);
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);assert.equal(await p.locator('.cpi-index').evaluate(e=>e.scrollWidth<=e.clientWidth+1),true);
   return chart.axes.proxy;
  }
  const scale=await inspect('2026-11','10');await p.selectOption('#cpi-tenor','5');assert.deepEqual(await inspect('2026-11','5'),scale);
  for(const date of missing){const b=p.locator('[data-gap-month="'+date+'"]');await b.focus();await b.press('Enter');assert.deepEqual(await inspect(date,'5'),scale)}
  await p.click('#language');await inspect('2026-12','5');await p.selectOption('#cpi-month','2022-01');await inspect('2022-01','5');
  await p.click('#cpi-reset');await inspect('2026-11','10');
  const urls=await p.locator('#cpi-study a').evaluateAll(a=>a.map(x=>x.getAttribute('href')));assert.deepEqual(urls,['/assets/bls-cpi-comparison.csv','https://www.bls.gov/news.release/archives/cpi_12102026.htm','https://www.bls.gov/cpi/notices/2026/12m-changes-202610.htm','https://github.com/Ernst-Chairy/market-atlas/blob/main/data/bls-cpi-20270101/README.md']);
  assert.equal(await p.locator('.market-nav').evaluate(e=>getComputedStyle(e).backgroundColor),'rgba(0, 0, 0, 0)');assert.deepEqual(errors,[]);await p.close();
 }
 for(const [locale,width] of [['en',390],['zh',1440]]){
  const ctx=await browser.newContext({viewport:{width,height:844},javaScriptEnabled:false});const p=await ctx.newPage();await p.goto(new URL((locale==='zh'?'zh/':'')+'curves/#cpi-study',base).href);
  assert.equal(await p.locator('#cpi-month').isVisible(),false);assert.equal(await p.locator('#cpi-chart').isVisible(),false);assert.equal(await p.locator('.cpi-gaps').isVisible(),false);assert.equal(await p.locator('#cpi-h').textContent(),'3.68%');assert.equal(await p.locator('#cpi-c').textContent(),'2.89%');assert.equal(await p.locator('#cpi-p').textContent(),locale==='en'?'2.15 pp':'2.15 个百分点');assert.equal(await p.locator('#cpi-h-index').textContent(),'336.040');assert.equal(await p.locator('#cpi-h-prior').textContent(),'324.122');assert.ok(await p.locator('#cpi-study noscript').textContent());await ctx.close();
 }
 console.log('CPI horizons: 8 native bilingual responsive views, 2 no-JS references, aligned months with independent % and pp scales, fixed 5/10 spread scale, all three real missing months, keyboard gap controls, exact source indices, resize fit, language/reset and four original links.');
}
