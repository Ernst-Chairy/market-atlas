import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir} from 'node:fs/promises';
export async function verifyDollarMonthly(browser,base){
 await mkdir('test-results',{recursive:true});
 for(const width of [320,390,820,1440]){
   for(const lang of ['en','zh']){
     const page=await browser.newPage({viewport:{width,height:844},reducedMotion:'reduce'});
     const errors=[];page.on('pageerror',e=>errors.push(e.message));
     const prefix=lang==='zh'?'zh/':'';
     await page.goto(new URL(prefix+'cross-border/',base).href);
     await page.locator('#research-chapters a[href="#dollar-monthly-study"]').click();
     await page.waitForURL(/#dollar-monthly-study$/);
     await page.waitForFunction(()=>{
       const r=document.getElementById('dollar-monthly-study').getBoundingClientRect(),mast=document.querySelector('.market-nav');
       return r.top>=mast.getBoundingClientRect().bottom-2&&r.top<innerHeight;
     });
     await page.locator('#fx-month-interactive').waitFor({state:'visible'});
     const text=id=>page.locator('#'+id).innerText(),values=()=>page.locator('[data-fx-end]').allTextContents();
     assert.equal(await page.locator('html').getAttribute('lang'),lang==='zh'?'zh-Hans':'en');
     assert.equal(await page.locator('#fx-month-base option').count(),250);
     assert.equal(await page.locator('#fx-month-end option').count(),250);
     assert.equal(await page.locator('#fx-month-base').inputValue(),'191');
     assert.equal(await page.locator('#fx-month-end').inputValue(),'250');
     assert.equal(await text('fx-month-inspect-label'),'2026-11');
     assert.deepEqual(await values(),['+6.04%','+6.32%','+7.16%','+7.81%','+5.03%','+4.90%']);
     assert.match(await text('fx-month-coverage'),/2021-12.*2026-11.*60/);
     const charts=page.locator('.fx-month-plots svg');
     assert.equal(await charts.count(),2);
     assert.equal(await page.locator('#fx-month-nominal-chart path[data-fx-series]').count(),3);
     assert.equal(await page.locator('#fx-month-real-chart circle[data-fx-point]').count(),3);
     assert.deepEqual(await charts.evaluateAll(es=>es.map(e=>[e.dataset.yMin,e.dataset.yMax])),[['95','115'],['95','115']]);
     assert.equal(await page.locator('[data-fx-group=eme] [data-fx-field=real]').innerText(),'106.9136');
     assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
     if(width===390||width===1440){
       await page.locator('#dollar-monthly-study h2').scrollIntoViewIfNeeded();
       await page.screenshot({path:'test-results/dollar-monthly-entry-'+lang+'-'+width+'.png',animations:'disabled'});
       await page.locator('.fx-month-plots').screenshot({path:'test-results/dollar-monthly-charts-'+lang+'-'+width+'.png',animations:'disabled'});
     }
     await page.locator('#fx-month-inspect').focus();
     await page.locator('#fx-month-inspect').press('Home');
     assert.equal(await text('fx-month-inspect-label'),'2021-12');
     assert.deepEqual(await page.locator('.fx-month-plots circle[data-fx-point]').evaluateAll(es=>es.map(e=>Number(e.dataset.fxValue))),[100,100,100,100,100,100]);
     assert.deepEqual(await page.locator('#fx-month-ledger [data-fx-field$=change]').allTextContents(),['0.00%','0.00%','0.00%','0.00%','0.00%','0.00%']);
     await page.locator('#fx-month-full').click();
     assert.match(await text('fx-month-coverage'),/2006-01.*2026-11.*251/);
     assert.deepEqual(await values(),['+22.80%','+17.48%','+15.87%','+29.11%','+31.60%','+6.91%']);
     if(width===390||width===1440)await page.locator('.fx-month-plots').screenshot({path:'test-results/dollar-monthly-full-'+lang+'-'+width+'.png',animations:'disabled'});
     await page.selectOption('#fx-month-base','249');
     assert.equal(await page.locator('#fx-month-end option[value="249"]').evaluate(e=>e.disabled),true);
     assert.match(await text('fx-month-coverage'),/2026-10.*2026-11.*2/);
     const close=await values();
     await page.locator('#language').click();
     assert.equal(await page.locator('#fx-month-base').inputValue(),'249');
     assert.equal(await page.locator('#fx-month-end').inputValue(),'250');
     assert.deepEqual(await values(),close);
     assert.equal(await page.locator('html').getAttribute('lang'),lang==='zh'?'en':'zh-Hans');
     await page.locator('#language').click();
     await page.locator('#fx-month-reset').click();
     assert.deepEqual(await values(),['+6.04%','+6.32%','+7.16%','+7.81%','+5.03%','+4.90%']);
     assert.equal(await text('fx-month-inspect-label'),'2026-11');
     const file=await page.request.get(new URL('assets/fed-h10-monthly-indices.csv',base).href);
     assert.equal(file.status(),200);
     assert.equal(createHash('sha256').update(await file.body()).digest('hex'),'27548f3ecd23288d4e7c248b81d9138b3407d63553ae014cdeef73006e54a844');
     assert.equal(await page.locator('#dollar-monthly-study a[download]').count(),1);
     await page.locator('#dollar-monthly-study details summary').click();
     assert.equal(await page.locator('#dollar-monthly-study .fx-month-source-list a').count(),6);
     assert.equal(await page.locator('#dollar-monthly-study .fx-month-source-list').isVisible(),true);
     assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
     await page.locator('[data-chapter-end="dollar-monthly-study"] a').click();
     await page.waitForURL(/#research-chapters$/);
     if(width===390){
       await page.goto(new URL(prefix+'methodology/#evidence-index',base).href);
       await page.locator('#evidence-query').waitFor({state:'visible'});
       await page.locator('#evidence-query').fill('fed-h10-monthly-indices.csv');
       assert.deepEqual(await page.locator('.evidence-row:visible').evaluateAll(es=>es.map(e=>e.dataset.evidenceKey)),['dollar-monthly']);
       await page.locator('[data-evidence-link=study]:visible').click();
       await page.waitForURL(/cross-border\/#dollar-monthly-study$/);
       assert.equal(await page.locator('#dollar-monthly-study h2').isVisible(),true);
     }
     assert.deepEqual(errors,[]);
     await page.close();
   }
 }
 for(const prefix of ['','zh/']){
   const page=await browser.newPage({javaScriptEnabled:false,viewport:{width:390,height:844}});
   await page.goto(new URL(prefix+'cross-border/#dollar-monthly-study',base).href);
   assert.equal(await page.locator('#fx-month-interactive').isVisible(),false);
   assert.equal(await page.locator('.fx-month-static').isVisible(),true);
   assert.deepEqual(await page.locator('.fx-month-static td').allTextContents(),['+6.04%','+6.32%','+7.16%','+7.81%','+5.03%','+4.90%']);
   assert.equal(await page.locator('#dollar-monthly-study a[download]').isVisible(),true);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await page.close();
 }
 console.log('Monthly nominal/real dollar: 8 bilingual responsive views, 2 native no-script views, all six original levels, shared axis, base/range/inspection/reset, source links and exact CSV.');
}
