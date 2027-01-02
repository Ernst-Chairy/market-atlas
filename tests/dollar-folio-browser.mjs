import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir} from 'node:fs/promises';
import {sample,changes} from '../docs/assets/dollar-rates.mjs';
export async function verifyDollarFolio(browser,base){
 await mkdir('test-results',{recursive:true});
 const directValue=(o,tenor)=>[o.previous,o.date,String(o.days),o.index.toFixed(4),(o.dollar>0?'+':'')+o.dollar.toFixed(5),(o[tenor===2?'rate2':'rate10']/100).toFixed(2),(o[tenor===2?'delta2':'delta10']>0?'+':'')+o[tenor===2?'delta2':'delta10'].toFixed(0)];
 for(const width of [320,390,820,1440]){
  for(const lang of ['en','zh']){
   const page=await browser.newPage({viewport:{width,height:844},reducedMotion:'reduce'});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(new URL((lang==='zh'?'zh/':'')+'portfolio/',base).href);
   await page.evaluate(()=>document.fonts.ready);
   await page.locator('a.dollar-risk-entry').click();
   await page.waitForURL(/#dollar-risk-study$/);
   await page.waitForFunction(()=>document.getElementById('dollar-risk-study').getBoundingClientRect().top>=document.querySelector('.market-nav').getBoundingClientRect().bottom-2);
   assert.equal(await page.locator('header.market-nav').count(),1);
   assert.equal(await page.locator('header.market-nav').evaluate(e=>getComputedStyle(e).backgroundColor),'rgba(0, 0, 0, 0)');
   assert.match(await page.locator('.portfolio-sky-paint').evaluate(e=>getComputedStyle(e).backgroundImage),/portfolio-sky-(portrait|landscape)\.webp/);
   const font=lang==='zh'?'Market Exhibition Script':'Market Navigation Tangerine';
   assert.equal(await page.locator('.dollar-folio-kicker').evaluate(async(e,font)=>{
     await document.fonts.ready;
     return getComputedStyle(e).fontFamily.includes(font)&&[...document.fonts].some(f=>f.family.includes(font)&&f.status==='loaded');
   },font),true);
   const assertWindow=async(end,window,tenor)=>{
    const s=sample(end,window,tenor),counts=[s.same,s.opposite,s.zero];
    assert.equal(await page.locator('#dollar-r').innerText(),s.coefficient===null?'—':s.coefficient.toFixed(3));
    assert.equal(await page.locator('#dollar-direction').innerText(),counts.join(' / '));
    assert.deepEqual(await page.locator('#dollar-direction-ribbon span').evaluateAll(es=>es.map(e=>Number(e.dataset.count))),counts);
    const bases=await page.locator('#dollar-direction-ribbon span').evaluateAll(es=>es.map(e=>parseFloat(e.style.flexBasis)));
    bases.forEach((v,i)=>assert.ok(Math.abs(v-100*counts[i]/s.rows.length)<.001));
    for(const [i,key] of ['same','opposite','zero'].entries())assert.equal(await page.locator('#dollar-scatter circle[data-direction="'+key+'"]').count(),counts[i]);
    assert.equal(await page.locator('#dollar-scatter path[data-zero-mark]').count(),s.zero);
    assert.equal(await page.locator('#dollar-scatter circle[data-direction="opposite"]').evaluateAll(es=>es.every(e=>e.getAttribute('fill')==='none')),true);
    assert.equal(await page.locator('#dollar-scatter circle[data-direction="same"]').evaluateAll(es=>es.every(e=>e.getAttribute('fill')!=='none')),true);
    assert.deepEqual(await page.locator('#dollar-pairs tr').evaluateAll(es=>es.map(e=>[...e.children].map(c=>c.textContent))),[...s.rows].reverse().map(o=>directValue(o,tenor)));
    assert.equal(await page.locator('#dollar-pairs tr').count(),s.rows.length);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
   };
   await assertWindow(changes.length-1,60,2);
   const plots=page.locator('.dollar-risk-plots svg');
   assert.equal(await plots.count(),2);
   if(width>760){const y=await plots.evaluateAll(es=>es.map(e=>e.getBoundingClientRect().top));assert.ok(Math.abs(y[0]-y[1])<=1,'Warm evidence plates must align');}
   assert.equal(await plots.evaluateAll(es=>es.every(e=>getComputedStyle(e).backgroundImage.includes('243, 235, 221'))),true);
   // Every numeric axis label must fit inside the SVG, even on phones.
   assert.equal(await plots.evaluateAll(es=>es.every(e=>[...e.querySelectorAll('text')].every(t=>{
     const r=t.getBBox();return r.x>=-.5&&r.x+r.width<=540.5&&r.y>=-.5&&r.y+r.height<=280.5;
   }))),true);
   const labels=lang==='zh'?['前一观察','当前观察','间隔天数','美元指数','美元变化 %','国债收益率 %','收益率变化 bp']:['Previous','Current','Calendar days','Dollar index','Dollar change %','Yield %','Yield change bp'];
   assert.deepEqual(await page.locator('#dollar-pairs tr').first().locator('td, th').evaluateAll(es=>es.map(e=>e.dataset.label)),labels);
   if(width<=760){
    const ledger=page.locator('.dollar-risk-ledger');
    assert.equal(await ledger.evaluate(e=>e.scrollWidth<=e.clientWidth+1&&getComputedStyle(e.querySelector('tbody tr')).display==='grid'),true);
    assert.equal(await page.locator('#dollar-pairs tr').first().evaluate(e=>{
      const outer=e.getBoundingClientRect();
      return [...e.children].every(c=>{const r=c.getBoundingClientRect();return r.left>=outer.left-1&&r.right<=outer.right+1&&c.scrollWidth<=c.clientWidth+1});
    }),true);
   }
   if(width===390||width===1440){
    await page.locator('#dollar-risk-study h2').scrollIntoViewIfNeeded();
    await page.screenshot({path:'test-results/dollar-folio-entry-'+lang+'-'+width+'.png',animations:'disabled'});
    await page.locator('.dollar-risk-plots').screenshot({path:'test-results/dollar-folio-plates-'+lang+'-'+width+'.png',animations:'disabled'});
    await page.locator('.dollar-risk-ledger').screenshot({path:'test-results/dollar-folio-register-'+lang+'-'+width+'.png',animations:'disabled'});
   }
   await page.selectOption('#dollar-tenor','10');await page.selectOption('#dollar-window','120');
   await assertWindow(changes.length-1,120,10);
   await page.selectOption('#dollar-end','0');
   await assertWindow(0,120,10);
   assert.match(await page.locator('#dollar-window-state').innerText(),lang==='zh'?/不足/:/Incomplete/);
   await page.click('#language');
   assert.equal(await page.locator('#dollar-end').inputValue(),'0');
   assert.equal(await page.locator('#dollar-window').inputValue(),'120');
   assert.equal(await page.locator('#dollar-tenor').inputValue(),'10');
   const firstLabel=await page.locator('#dollar-pairs tr').first().locator('td').first().getAttribute('data-label');
   assert.equal(firstLabel,lang==='zh'?'Previous':'前一观察');
   await assertWindow(0,120,10);
   const csv=await page.request.get(new URL('assets/dollar-rates-paired.csv',base).href);
   assert.equal(csv.status(),200);assert.equal(createHash('sha256').update(await csv.body()).digest('hex'),'a540114b13754f7373554099b64b51418c5112bb43a82daaa011edccc29eeef4');
   assert.equal(await page.locator('.dollar-risk-download').getAttribute('download'),'');
   await page.locator('#dollar-risk-study summary').click();
   assert.equal(await page.locator('#dollar-risk-study details li a').count(),4);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
   assert.deepEqual(errors,[]);
   await page.close();
  }
 }
 console.log('Shared trajectories folio: 8 real bilingual viewport cases, complete and incomplete windows, direction ribbon/count and glyph parity, uncropped mobile register, all seven exact source fields, source links, font, preserved art, and CSV.');
}
