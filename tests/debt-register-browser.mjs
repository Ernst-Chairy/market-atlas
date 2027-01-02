import assert from 'node:assert/strict';
import {debtRows,compare,cents,usd,debtBillions,debtComposition} from '../docs/assets/treasury-debt.mjs';
const keys=['public','intra','total'];
const sign=(v,format=usd)=>v>0n?'+'+format(v):format(v);
const pct=v=>v.toFixed(4)+'%';
const pp=v=>(v>0?'+':v<0?'−':'')+Math.abs(v).toFixed(4)+' pp';
export async function verifyDebtRegister(browser,base){
 for(const width of [320,390,820,1440])for(const lang of ['en','zh']){
  const p=await browser.newPage({viewport:{width,height:844},reducedMotion:'reduce'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(new URL((lang==='zh'?'zh/':'')+'flows/#treasury-debt-study',base).href);
  await p.waitForFunction(()=>document.querySelector('#debt-a').options.length===60);
  await p.evaluate(()=>document.fonts.ready);
  const txt=id=>p.locator('#'+id).textContent();
  async function inspect(ia,ib,unit){
   const v=compare(ia,ib),c=debtComposition(v),fmt=unit==='bn'?debtBillions:usd;
   assert.equal(await txt('debt-period'),v.dateA+' → '+v.dateB);
   assert.equal(await txt('debt-share-a'),pct(c.shares[0]));
   assert.equal(await txt('debt-share'),pct(c.shares[1]));
   assert.equal(await txt('debt-share-change'),pp(c.shareChange));
   assert.equal(await txt('debt-residual'),'0.00 USD');
   for(let i=0;i<3;i++){
    const k=keys[i];
    assert.equal(await txt('debt-a-'+k),fmt(v.A[i]));
    assert.equal(await txt('debt-b-'+k),fmt(v.B[i]));
    assert.equal(await txt('debt-d-'+k),sign(v.change[i],fmt));
    assert.equal(await p.locator('#debt-d-'+k).getAttribute('title'),sign(v.change[i])+' USD');
    assert.equal(await txt('debt-bridge-'+k),sign(v.change[i],debtBillions));
    const fill=p.locator('[data-component="'+k+'"] .debt-bridge-fill');
    assert.equal(await fill.getAttribute('data-direction'),v.change[i]<0n?'negative':v.change[i]>0n?'positive':'zero');
    assert.ok(Math.abs(await fill.evaluate(e=>parseFloat(e.style.getPropertyValue('--extent')))-c.extents[i])<.000001);
   }
   assert.equal(await p.locator('#debt-chart path[data-series]').count(),3);
   assert.equal(await p.locator('#debt-chart circle[data-period]').count(),ia===ib?3:6);
   assert.equal(await p.locator('#debt-chart').evaluate(e=>[...e.querySelectorAll('text')].every(t=>{const r=t.getBBox(),v=e.viewBox.baseVal;return r.x>=-.1&&r.x+r.width<=v.width+.1&&r.y>=-.1&&r.y+r.height<=v.height+.1})),true);
   assert.equal(await p.locator('.debt-table').evaluate(e=>e.scrollWidth<=e.clientWidth+1),true);
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
  }
  assert.equal(await p.locator('#debt-b option').count(),60);
  assert.equal(await p.locator('#debt-unit').inputValue(),'usd');
  await inspect(58,59,'usd');
  await p.selectOption('#debt-unit','bn');await inspect(58,59,'bn');
  await p.click('#debt-all');await inspect(0,59,'bn');
  await p.selectOption('#debt-a','59');await inspect(59,59,'bn');
  await p.selectOption('#debt-b','0');await inspect(59,0,'bn');
  await p.click('#language');assert.equal(await p.locator('#debt-unit').inputValue(),'bn');await inspect(59,0,'bn');
  await p.selectOption('#debt-unit','usd');await inspect(59,0,'usd');
  await p.click('#debt-reset');await inspect(58,59,'usd');
  assert.equal(await p.locator('.market-nav').evaluate(e=>getComputedStyle(e).backgroundColor),'rgba(0, 0, 0, 0)');
  assert.deepEqual(errors,[]);await p.close();
 }
 for(const width of [390,1440]){
  const ctx=await browser.newContext({viewport:{width,height:844},javaScriptEnabled:false});
  const p=await ctx.newPage();await p.goto(new URL('flows/#treasury-debt-study',base).href);
  assert.equal(await p.locator('#debt-a').isVisible(),false);
  assert.equal(await p.locator('#debt-b-total').textContent(),'40,902,130,961,921.10');
  assert.equal(await p.locator('#debt-d-total').textContent(),'−3,912,965,605.98');
  assert.ok(await p.locator('#treasury-debt-study noscript').textContent());
  assert.equal(await p.locator('.debt-table').evaluate(e=>e.scrollWidth<=e.clientWidth+1),true);
  await ctx.close();
 }
 console.log('Debt register: eight native bilingual responsive views, exact source stock accounting, signed bridge and zero/reverse interval, unit precision, share percentage points, language/reset, adaptive chart, two static no-JS views.');
}
