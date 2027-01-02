import assert from 'node:assert/strict';
import {tradeMonths,tradeAnnual,history,observe,format,signed} from '../docs/assets/census-trade.mjs';
const keys=['total','goods','services'];
export async function verifyTradeLens(browser,base){
 for(const width of [320,390,820,1440])for(const locale of ['en','zh']){
  const p=await browser.newPage({viewport:{width,height:844},reducedMotion:'reduce'}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(new URL((locale==='zh'?'zh/':'')+'flows/#census-trade-study',base).href);await p.waitForFunction(()=>document.querySelector('#trade-month').options.length===60);await p.evaluate(()=>document.fonts.ready);
  const txt=id=>p.locator('#'+id).textContent();
  async function inspect(i,mode,lens){
   const v=observe(i,mode),zh=(await p.locator('html').getAttribute('lang')).startsWith('zh'),prev=tradeMonths[i+11][0],prior=tradeMonths[i][0],rollingFrom=tradeMonths[i+1][0];
   const field=lens==='current'?'current':lens,r=v[field],res=lens==='current'?v.rounding:lens==='mom'?v.momRounding:v.deltaRounding,fmt=lens==='current'?format:signed;
   for(const [k,x] of [['current',v.date],['previous',prev],['mom',prev+' → '+v.date],['prior',prior],['delta',prior+' → '+v.date],['rolling',rollingFrom+' → '+v.date]])assert.equal(await txt('trade-period-'+k),x);
   assert.equal(await p.locator('#trade-state').getAttribute('data-state'),v.current?'published':'missing');
   assert.ok((await txt('trade-rolling-state')).includes(rollingFrom));assert.ok((await txt('trade-rolling-state')).includes(v.date));assert.match(await txt('trade-rolling-state'),v.rolling?(zh?/12个已公布连续月/:/12 consecutive published months/):(zh?/不可算/:/unavailable/));
   for(const [j,k] of keys.entries())for(const [f,fn] of [['current',format],['previous',format],['prior',format],['mom',signed],['delta',signed],['rolling',format]])assert.equal(await txt('trade-'+f+'-'+k),fn(v[f]?.[j]??null));
   for(const [k,num] of [['goods',r?.[1]],['services',r?.[2]],['residual',res],['total',r?.[0]]]){assert.equal(await txt('trade-lens-'+k),fmt(num??null));assert.equal(await p.locator('#trade-lens-'+k).getAttribute('data-sign'),num===null||num===undefined?'missing':num<0?'negative':num>0?'positive':'zero')}
   assert.equal(await p.locator('[data-trade-lens][aria-pressed=true]').getAttribute('data-trade-lens'),lens);
   assert.equal(await txt('trade-lens-period'),lens==='mom'?prev+' → '+v.date:lens==='delta'?prior+' → '+v.date:v.date);
   assert.match(await txt('trade-lens-total-label'),lens==='current'?(zh?/公布总计/:/Reported total/):(zh?/派生/:/derived/));
   if(r){assert.equal(r[1]+r[2]+res,r[0]);assert.match(await txt('trade-lens-check'),/= 0$/)}else assert.match(await txt('trade-lens-check'),zh?/未公布/:/unpublished/);
   const graph=await p.locator('#trade-chart').evaluate(s=>{const v=s.viewBox.baseVal;return {width:v.width,gaps:[...s.querySelectorAll('[data-gap]')].map(x=>x.dataset.gap),series:s.querySelectorAll('path[data-series]').length,dates:[...s.querySelectorAll('[data-selected],[data-reference]')].map(e=>[e.dataset.selected??e.dataset.reference,e.getAttribute('x1')]),markers:[...s.querySelectorAll('circle')].map(x=>x.dataset.period),paths:[...s.querySelectorAll('path[data-series]')].map(x=>x.getAttribute('d')),fits:[...s.querySelectorAll('text')].every(x=>{const b=x.getBBox();return b.x>=-.1&&b.x+b.width<=v.width+.1&&b.y>=-.1&&b.y+b.height<=v.height+.1})}});
   assert.equal(graph.width,width<=680?360:700);assert.deepEqual(graph.gaps,['2026-11','2026-12']);assert.equal(graph.series,3);for(const d of graph.paths)assert.equal(d.match(/[ML]/g).length,58);assert.ok(graph.fits);
   const refIndex=lens==='mom'?i-1:lens==='delta'?i-12:null;
   assert.equal(graph.markers.filter(x=>x==='current').length,v.current?3:0);assert.equal(graph.markers.filter(x=>x==='reference').length,v.current&&refIndex!==null&&refIndex>=0?3:0);
   assert.equal(graph.dates.at(-1)[0],v.date);
   for(const sel of ['.trade-monthly','.trade-annual','.trade-ledger-equation'])assert.equal(await p.locator(sel).evaluate(e=>e.scrollWidth<=e.clientWidth+1),true);
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
  }
  await inspect(57,'balance','current');
  for(const lens of ['mom','delta']){const button=p.locator('[data-trade-lens="'+lens+'"]');await button.focus();await button.press('Enter');await inspect(57,'balance',lens)}
  assert.equal(await txt('trade-lens-residual'),'+1');
  for(const mode of ['exports','imports']){await p.selectOption('#trade-mode',mode);await inspect(57,mode,'delta')}
  await p.selectOption('#trade-month','0');await inspect(0,'imports','delta');assert.match(await txt('trade-chart-reference'),zhRegex(await p.locator('html').getAttribute('lang')));
  await p.selectOption('#trade-month','58');await inspect(58,'imports','delta');await p.selectOption('#trade-month','59');await inspect(59,'imports','delta');
  await p.click('#language');await inspect(59,'imports','delta');await p.click('[data-trade-lens="mom"]');await inspect(59,'imports','mom');
  await p.click('#trade-reset');await inspect(57,'balance','current');
  const annual=await p.locator('.trade-annual tbody tr').evaluateAll(rows=>rows.map(r=>({year:r.dataset.year,count:r.dataset.monthCount,partial:r.hasAttribute('data-partial'),data:[...r.querySelectorAll('td>span:last-child')].map(x=>x.textContent)})));
  assert.deepEqual(annual,tradeAnnual.map(r=>({year:r[0],count:String(r[1]),partial:r[1]!==12,data:r.slice(2,5).map(format)})));assert.equal(await p.locator('.trade-annual [data-partial]').count(),1);
  assert.equal(await p.locator('#census-trade-study a').count(),6);assert.equal(await p.locator('.market-nav').evaluate(e=>getComputedStyle(e).backgroundColor),'rgba(0, 0, 0, 0)');assert.deepEqual(errors,[]);await p.close();
 }
 for(const [locale,width] of [['en',390],['zh',1440]]){
  const ctx=await browser.newContext({viewport:{width,height:844},javaScriptEnabled:false});const p=await ctx.newPage();await p.goto(new URL((locale==='zh'?'zh/':'')+'flows/#census-trade-study',base).href);
  assert.equal(await p.locator('#trade-month').isVisible(),false);assert.equal(await p.locator('#trade-chart').isVisible(),false);assert.equal(await p.locator('.trade-lens-tabs').isVisible(),false);assert.equal(await p.locator('#trade-lens-total').textContent(),'−120,267');assert.equal(await p.locator('#trade-lens-goods').textContent(),'−150,253');assert.equal(await p.locator('#trade-lens-services').textContent(),'29,986');assert.equal(await p.locator('#trade-lens-residual').textContent(),'0');assert.equal(await p.locator('#trade-delta-rounding').textContent(),'+1');assert.equal(await p.locator('#trade-period-rolling').textContent(),'2025-11 → 2026-10');assert.equal(await p.locator('.trade-annual [data-month-count="10"]').count(),1);assert.ok(await p.locator('#census-trade-study noscript').textContent());await ctx.close();
 }
 console.log('Trade reading lens: 8 bilingual responsive views and 2 no-JS references; all three measures/lenses, real comparison periods and exact residuals, trailing calendar window, initial out-of-chart 2021 reference, 58 observed + two missing months, keyboard selection, annual 12-vs-10 month distinction, language/reset, responsive charts and uncropped original ledgers.');
}
function zhRegex(lang){return lang.startsWith('zh')?/范围外/:/outside the plotted/}
