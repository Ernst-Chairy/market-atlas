import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {codes,categories,dates,series,compare} from '../docs/assets/cftc-cot.mjs';
const fmt=x=>x.toLocaleString('en-US'),signed=x=>(x>0?'+':x<0?'−':'')+fmt(Math.abs(x)),pct=x=>(x>0?'+':x<0?'−':'')+Math.abs(x).toFixed(2)+'%',pp=x=>(x>0?'+':x<0?'−':'')+Math.abs(x).toFixed(2)+' pp';
export async function verifyCotBalance(browser,base){
 await mkdir('test-results',{recursive:true});
 for(const width of [320,390,820,1440])for(const lang of ['en','zh']){
  const p=await browser.newPage({viewport:{width,height:844},reducedMotion:'reduce'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(new URL((lang==='zh'?'zh/':'')+'futures/#cot-study',base).href);
  await p.evaluate(()=>document.fonts.ready);
  assert.match(await p.locator('.futures-covenant-paint').evaluate(e=>getComputedStyle(e).backgroundImage),/futures-covenant-(portrait|landscape)\.webp/);
  assert.equal(await p.locator('.futures-covenant-paint').evaluate(e=>getComputedStyle(e).animationPlayState),'paused');
  assert.equal(await p.locator('.market-nav').evaluate(e=>getComputedStyle(e).backgroundColor),'rgba(0, 0, 0, 0)');
  async function inspect(code,a,b,category){
   const r=compare(code,a,b,category),seriesData=series(code,category);
   assert.deepEqual(await Promise.all(['cot-oi','cot-oi-b','cot-net','cot-net-b','cot-share','cot-share-b'].map(id=>p.locator('#'+id).textContent())),[fmt(r.first.oi),fmt(r.second.oi),signed(r.A.net),signed(r.B.net),pct(r.A.share),pct(r.B.share)]);
   for(const [id,value] of [['cot-oi-change',signed(r.oiChange)],['cot-net-change',signed(r.netChange)],['cot-share-change',pp(r.shareChange)]])assert.ok((await p.locator('#'+id).textContent()).endsWith(value));
   assert.deepEqual(await p.locator('#cot-rows tr').evaluateAll(es=>es.map(e=>[e.dataset.category,...[...e.querySelectorAll('td')].map(c=>c.textContent)])),r.first.positions.map((A,i)=>{const B=r.second.positions[i];return[A.category,fmt(A.long),fmt(A.short),A.spread===null?'—':fmt(A.spread),signed(A.net),pct(A.share),signed(B.net),signed(A.net-B.net)]}));
   assert.equal(await p.locator('#cot-rows tr[data-selected=true]').getAttribute('data-category'),category);
   const values=r.first.positions.flatMap((A,i)=>[A.net,r.second.positions[i].net]),max=Math.max(1,...values.map(Math.abs));
   assert.equal(Number(await p.locator('#cot-balance-axis').getAttribute('data-scale')),max);
   assert.deepEqual(await p.locator('#cot-balance .cot-net-track output').allTextContents(),values.map(signed));
   const bars=await p.locator('#cot-balance .cot-track i').evaluateAll(es=>es.map(e=>[parseFloat(e.style.left),parseFloat(e.style.width),e.dataset.sign]));
   bars.forEach(([l,w,s],i)=>{const v=values[i],expected=Math.abs(v)/max*50;assert.ok(Math.abs(w-expected)<.0001);assert.ok(Math.abs(l-(v<0?50-expected:50))<.0001);assert.equal(s,v<0?'negative':v>0?'positive':'zero')});
   assert.ok((await p.locator('#cot-balance-sum').textContent()).includes('A: 0 · B: 0'));
   for(const [id,key] of [['cot-net-chart','net'],['cot-share-chart','share']]){
    const svg=p.locator('#'+id),path=svg.locator('path[data-series]');
    assert.equal(await path.getAttribute('data-series'),key);
    assert.equal((await path.getAttribute('d')).match(/[ML]/g).length,seriesData.length);
    assert.equal(await svg.locator('circle[data-marker=A]').count(),1);
    assert.equal(await svg.locator('path[data-marker=B]').count(),1);
    assert.equal(await svg.evaluate(e=>[...e.querySelectorAll('text')].every(t=>{const r=t.getBBox(),v=e.viewBox.baseVal;return r.x>=-.1&&r.x+r.width<=v.width+.1&&r.y>=-.1&&r.y+r.height<=v.height+.1})),true);
   }
   assert.equal(await p.locator('.cot-table-wrap').evaluate(e=>e.scrollWidth<=e.clientWidth+1),true);
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
  }
  const ds=dates(codes[0]);await inspect(codes[0],ds.at(-1),ds[0],'managed');
  const screenshots=async(entries)=>{if([390,1440].includes(width))for(const [name,id] of entries){await p.locator(id).evaluate(e=>window.scrollBy(0,e.getBoundingClientRect().top-130));await p.waitForTimeout(150);await p.screenshot({path:'test-results/cot-balance-'+name+'-'+lang+'-'+width+'.png'})}};
  await screenshots([['entry','#cot-study'],['mirror','#cot-balance-axis'],['charts','.cot-plots'],['register','.cot-table-wrap']]);
  await p.locator('#cot-balance button[data-category=producer]').click();
  assert.equal(await p.locator('#cot-category').inputValue(),'producer');
  assert.equal(await p.locator('#cot-balance button[data-category=producer]').getAttribute('aria-pressed'),'true');
  assert.equal(await p.locator('#cot-balance button[data-category=producer]').evaluate(e=>e===document.activeElement),true);
  await inspect(codes[0],ds.at(-1),ds[0],'producer');
  assert.equal(await p.locator('#cot-rows tr[data-selected=true] td').nth(2).innerText(),'—');
  await p.selectOption('#cot-market',codes[1]);const wti=dates(codes[1]);
  await p.locator('#cot-balance button[data-category=swap]').focus();await p.keyboard.press('Enter');
  await p.selectOption('#cot-date-a',wti[10]);await inspect(codes[1],wti[10],wti[0],'swap');
  await p.selectOption('#cot-market',codes[2]);const corn=dates(codes[2]);
  await p.selectOption('#cot-category','managed');await inspect(codes[2],corn[10],corn[0],'managed');
  await screenshots([['corn','#cot-balance-axis']]);
  await p.selectOption('#cot-date-b',corn[10]);await inspect(codes[2],corn[10],corn[10],'managed');
  await p.click('#language');await inspect(codes[2],corn[10],corn[10],'managed');
  await p.click('#cot-reset');await inspect(codes[0],ds.at(-1),ds[0],'managed');
  assert.deepEqual(errors,[]);await p.close();
 }
 console.log('COT balance: 8 bilingual responsive cases, exact five categories and source fields, symmetric signed bars/dates/zero balance, keyboard/mouse category selection, separate historical contracts and percentage axes, uncropped register and preserved sail.');
}
