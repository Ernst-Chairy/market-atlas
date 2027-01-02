import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {byTerm,shares,compare} from '../docs/assets/treasury-auctions.mjs';
const fmt=(v,exact=false)=>v===null?'—':exact?v.toLocaleString('en-US'):(v/1e9).toLocaleString('en-US',{minimumFractionDigits:3,maximumFractionDigits:3});
const signed=(v,d)=>v===null?'—':(v>0?'+':v<0?'−':'')+Math.abs(v).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const fields=['offering','competitive','dealer','direct','indirect','noncompetitive','fima','insideDerived','insidePublished','soma','grand'],categories=['dealer','direct','indirect'];
export async function verifyAuctionRegister(browser,base){
 await mkdir('test-results',{recursive:true});
 for(const width of [320,390,820,1440])for(const lang of ['en','zh']){
  const p=await browser.newPage({viewport:{width,height:844},reducedMotion:'reduce'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(new URL((lang==='zh'?'zh/':'')+'bonds/#treasury-auction-study',base).href);
  await p.evaluate(()=>document.fonts.ready);
  assert.match(await p.locator('.bond-time-paint').evaluate(e=>getComputedStyle(e).backgroundImage),/bond-time-(portrait|landscape)\.webp/);
  assert.equal(await p.locator('#bond-time-motion').getAttribute('aria-pressed'),'true');
  assert.equal(await p.locator('.bond-time-paint').evaluate(e=>getComputedStyle(e).animationPlayState),'paused');
  assert.equal(await p.locator('.market-nav').evaluate(e=>getComputedStyle(e).backgroundColor),'rgba(0, 0, 0, 0)');
  async function inspect(term,ia,ib,metric,exact){
   const records=byTerm(term),a=records[ia],b=records[ib],d=compare(a,b);
   assert.deepEqual(await Promise.all(['auction-high-a','auction-high','auction-cover-a','auction-cover','auction-offer-a','auction-offer','auction-award-a','auction-award'].map(id=>p.locator('#'+id).textContent())),[(a.highYield/1000).toFixed(3)+'%',(b.highYield/1000).toFixed(3)+'%',(a.cover/100).toFixed(2),(b.cover/100).toFixed(2),fmt(a.offering),fmt(b.offering),fmt(a.insideDerived),fmt(b.insideDerived)]);
   assert.equal(await p.locator('#auction-yield-change').textContent(),signed(d.yieldDelta,1)+' bp');
   assert.equal(await p.locator('#auction-cover-change').textContent(),signed(d.coverDelta,2));
   assert.deepEqual(await p.locator('#auction-ledger tr').evaluateAll(es=>es.map(e=>[e.dataset.amount,...[...e.querySelectorAll('td')].map(c=>c.textContent)])),fields.map(k=>[k,fmt(a[k],exact),fmt(b[k],exact),a[k]===null||b[k]===null?'—':signed(exact?b[k]-a[k]:(b[k]-a[k])/1e9,exact?0:3)]));
   assert.deepEqual(await p.locator('#auction-ledger tr td[title]').evaluateAll(es=>es.map(e=>e.title)),fields.flatMap(k=>[a[k]===null?'':String(a[k]),b[k]===null?'':String(b[k])]));
   const aa=shares(a),bb=shares(b);
   assert.deepEqual(await p.locator('#auction-share-comparison .auction-share-track output').allTextContents(),categories.flatMap(k=>[aa[k].toFixed(2)+'%',bb[k].toFixed(2)+'%']));
   const actual=await p.locator('#auction-share-comparison .auction-share-track i').evaluateAll(es=>es.map(e=>parseFloat(e.style.width)));
   actual.forEach((n,i)=>assert.ok(Math.abs(n-categories.flatMap(k=>[aa[k],bb[k]])[i])<.001));
   const delta=await p.locator('#auction-share-comparison .auction-share-delta').allTextContents();
   delta.forEach((v,i)=>assert.ok(v.startsWith(signed(bb[categories[i]]-aa[categories[i]],2))));
   const count=metric==='shares'?3:1,normal=records.filter(r=>!r.special);
   assert.equal(await p.locator('#auction-chart [data-auction-point=true]').count(),normal.length*count);
   assert.equal(await p.locator('#auction-chart [data-special=true]').count(),(records.length-normal.length)*count);
   const breaks=normal.filter((r,i)=>i===0||((Date.parse(r.date)-Date.parse(normal[i-1].date))/86400000)>45).length;
   assert.deepEqual(await p.locator('#auction-chart path[data-series]').evaluateAll(es=>es.map(e=>[e.getAttribute('d').match(/M/g).length,e.getAttribute('d').match(/[ML]/g).length])),Array.from({length:count},()=>[breaks,normal.length]));
   if(metric==='shares')assert.equal(await p.locator('#auction-chart path[data-series]').evaluateAll(es=>new Set(es.map(e=>e.getAttribute('stroke-dasharray'))).size),3);
   for(const [label,r] of [['A',a],['B',b]])assert.ok((await p.locator('#auction-identities [data-period='+label+'] a').getAttribute('href')).endsWith('/'+r.pdf));
   assert.equal(await p.locator('#auction-chart').evaluate(e=>[...e.querySelectorAll('text')].every(t=>{const r=t.getBBox(),v=e.viewBox.baseVal;return r.x>=-.1&&r.x+r.width<=v.width+.1&&r.y>=-.1&&r.y+r.height<=v.height+.1})),true);
   assert.equal(await p.locator('.auction-ledger').evaluate(e=>e.scrollWidth<=e.clientWidth+1),true);
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
  }
  let records=byTerm('2-Year');
  await inspect('2-Year',records.length-2,records.length-1,'yield',false);
  const screenshots=async(entries)=>{if([390,1440].includes(width))for(const [name,id] of entries){await p.locator(id).evaluate(e=>window.scrollBy(0,e.getBoundingClientRect().top-130));await p.waitForTimeout(150);await p.screenshot({path:'test-results/auction-register-'+name+'-'+lang+'-'+width+'.png'})}};
  await screenshots([['entry','#treasury-auction-study'],['comparison','.auction-metrics'],['history','#auction-chart'],['shares','#auction-share-comparison'],['ledger','.auction-ledger']]);
  await p.selectOption('#auction-ledger-unit','usd');
  await inspect('2-Year',records.length-2,records.length-1,'yield',true);
  await screenshots([['exact','.auction-ledger']]);
  await p.selectOption('#auction-term','5-Year');records=byTerm('5-Year');const unusual=records.findIndex(r=>r.special);
  await p.selectOption('#auction-a',String(unusual));await p.selectOption('#auction-metric','shares');
  await inspect('5-Year',unusual,records.length-1,'shares',true);
  assert.match(await p.locator('#auction-warning').textContent(),lang==='zh'?/剩余2年/:/remaining 2Y/);
  assert.equal(await p.locator('#auction-ledger tr[data-amount=insidePublished] td').first().textContent(),'—');
  await screenshots([['special','#auction-chart']]);
  await p.click('#language');assert.equal(await p.locator('#auction-ledger-unit').inputValue(),'usd');await inspect('5-Year',unusual,records.length-1,'shares',true);
  await p.selectOption('#auction-term','10-Year');records=byTerm('10-Year');
  await p.selectOption('#auction-metric','inside');await p.selectOption('#auction-b',String(records.length-2));await inspect('10-Year',records.length-2,records.length-2,'inside',true);
  assert.deepEqual(errors,[]);await p.close();
 }
 console.log('Auction register: 8 bilingual responsive views, all A/B original-dollar fields and precise toggles, share tracks/deltas, true gap breaks and special excluded markers, PDF identity, local state and uncropped register.');
}
