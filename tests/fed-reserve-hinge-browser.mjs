import assert from 'node:assert/strict';
import {rows,bridge} from '../docs/assets/fed-reserves.mjs';
const fmt=v=>(v/1000).toLocaleString('en-US',{minimumFractionDigits:3,maximumFractionDigits:3}).replace('-','−');
const signed=v=>(v>0?'+':'')+fmt(v);const raw=v=>v===0?'0':(v>0?'+':'−')+Math.abs(v).toLocaleString('en-US');
const keys=['supply','currency','tga','rrp','other','residual','reserve'];
export async function verifyReserveHinge(browser,base){
 for(const width of [320,390,820,1440])for(const locale of ['en','zh']){
  const p=await browser.newPage({viewport:{width,height:844},reducedMotion:'reduce'}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(new URL((locale==='zh'?'zh/':'')+'flows/#fed-reserve-study',base).href);await p.waitForFunction(()=>document.querySelector('#reserve-a').options.length===261);await p.evaluate(()=>document.fonts.ready);
  const txt=id=>p.locator('#'+id).textContent();
  async function inspect(ia,ib,part,layer){
   const a=rows[ia],b=rows[ib],v=bridge(a,b),delta=b[part]-a[part],contribution=part==='reserve'?v.reserve:v.parts[part],zh=(await p.locator('html').getAttribute('lang')).startsWith('zh');
   assert.equal(await txt('reserve-level'),fmt(b.reserve));assert.equal(await txt('reserve-change'),signed(v.reserve));assert.equal(await txt('reserve-supply-change'),signed(v.parts.supply));assert.equal(await txt('reserve-absorb-change'),signed(v.absorb));
   for(const [pre,r] of [['a',a],['b',b]]){assert.equal(await txt('reserve-identity-'+pre+'-date'),r.date);assert.equal(r.supply-r.absorb-r.residual,r.reserve);for(const k of ['supply','absorb','reserve','residual'])assert.equal(await txt('reserve-identity-'+pre+'-'+k),k==='residual'?signed(r[k]):fmt(r[k]));assert.equal(await txt('reserve-identity-'+pre+'-em'),raw(r.residual)+' '+(zh?'百万美元':'USD m'))}
   for(const k of keys){const n=k==='reserve'?v.reserve:v.parts[k],row=p.locator('[data-part="'+k+'"]');assert.equal(await row.locator('output').textContent(),signed(n));assert.equal(await row.getAttribute('data-direction'),n<0?'negative':n>0?'positive':'zero');assert.equal(await row.locator('button').getAttribute('aria-pressed'),String(part===k))}
   assert.equal(await txt('reserve-inspector-a-date'),a.date);assert.equal(await txt('reserve-inspector-b-date'),b.date);assert.equal(await txt('reserve-inspector-a'),fmt(a[part]));assert.equal(await txt('reserve-inspector-b'),fmt(b[part]));assert.equal(await txt('reserve-inspector-delta'),signed(delta));assert.equal(await txt('reserve-inspector-contribution'),signed(contribution));assert.ok((await txt('reserve-inspector-raw')).includes(raw(delta)+' → '+raw(contribution)));
   assert.equal(v.check,0);assert.match(await txt('reserve-reconciliation'),zh?/对账差 0 百万美元/:/difference 0 USD million/);
   for(const k of ['supply','absorb','reserve','currency','tga','rrp','other','residual']) assert.deepEqual(await p.locator('#reserve-ledger [data-level="'+k+'"] td>span:last-child').allTextContents(),[fmt(a[k]),fmt(b[k]),signed(b[k]-a[k])]);
   const chart=await p.locator('#reserve-history').evaluate(s=>{const v=s.viewBox.baseVal;return {width:v.width,series:[...s.querySelectorAll('polyline')].map(x=>x.dataset.series),markers:s.querySelectorAll('circle[data-period]').length,visible:[...s.querySelectorAll('text')].every(x=>{const b=x.getBBox();return b.x>=-.1&&b.x+b.width<=v.width+.1&&b.y>=-.1&&b.y+b.height<=v.height+.1})}});
   assert.equal(chart.width,width<=680?360:720);assert.deepEqual(chart.series,layer==='identity'?['supply','absorb','reserve']:['currency','tga','rrp','other']);assert.equal(chart.markers,chart.series.length*(ia===ib?1:2));assert.equal(chart.visible,true);
   for(const sel of ['.fed-reserve-ledger','.reserve-identity-table','.reserve-inspector'])assert.equal(await p.locator(sel).evaluate(e=>e.scrollWidth<=e.clientWidth+1),true);
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
  }
  await inspect(259,260,'tga','identity');for(const k of keys){const button=p.locator('[data-part="'+k+'"] button');await button.focus();await button.press('Enter');await inspect(259,260,k,'identity')}
  await p.selectOption('#reserve-layer','components');await inspect(259,260,'reserve','components');
  await p.click('#reserve-year');await p.locator('[data-part="residual"] button').click();await inspect(208,260,'residual','components');assert.equal(await txt('reserve-inspector-delta'),'−0.001');assert.equal(await txt('reserve-inspector-contribution'),'+0.001');
  await p.click('#reserve-full');await inspect(0,260,'residual','components');
  const neg=rows.findIndex(r=>r.residual===-1);await p.selectOption('#reserve-a',String(neg));await inspect(neg,260,'residual','components');assert.equal(await txt('reserve-identity-a-residual'),'−0.001');
  await p.selectOption('#reserve-b',String(neg));await inspect(neg,neg,'residual','components');
  await p.selectOption('#reserve-a','260');await inspect(260,neg,'residual','components');
  await p.click('#language');await inspect(260,neg,'residual','components');await p.click('#reserve-last-week');await inspect(259,260,'residual','components');
  await p.locator('#fed-reserve-study details summary').click();assert.match(await p.locator('#fed-reserve-study details').textContent(),/S−D−R/);assert.ok(!(await p.locator('#fed-reserve-study details').textContent()).includes('S−A−R'));
  assert.equal(await p.locator('#fed-reserve-study a').count(),9);assert.equal(await p.locator('.market-nav').evaluate(e=>getComputedStyle(e).backgroundColor),'rgba(0, 0, 0, 0)');assert.deepEqual(errors,[]);await p.close();
 }
 for(const [locale,width] of [['en',390],['zh',1440]]){
  const ctx=await browser.newContext({viewport:{width,height:844},javaScriptEnabled:false});const p=await ctx.newPage();await p.goto(new URL((locale==='zh'?'zh/':'')+'flows/#fed-reserve-study',base).href);
  assert.equal(await p.locator('#reserve-a').isVisible(),false);assert.equal(await p.locator('.reserve-inspector').isVisible(),false);assert.equal(await p.locator('#reserve-history').isVisible(),false);assert.equal(await p.locator('#reserve-level').textContent(),'2,954.369');assert.equal(await p.locator('#reserve-identity-a-supply').textContent(),'6,809.993');assert.equal(await p.locator('#reserve-identity-b-reserve').textContent(),'2,954.369');assert.equal(await p.locator('#reserve-bridge-bars [data-part=tga] output').textContent(),'−52.664');assert.equal(await p.locator('#reserve-ledger [data-level=reserve] td>span:last-child').last().textContent(),'−51.784');assert.ok(await p.locator('#fed-reserve-study noscript').textContent());await ctx.close();
 }
 console.log('Reserve hinge: 8 native bilingual responsive views and 2 static no-JS references; exact A/B stock identities, all signed bridge contributions and inspected raw values, actual −1m/+1m residual, keyboard selection, same/reverse/full/52-week presets, charts, unclipped ledger, language persistence and nine source/download links.');
}
