import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import {verifyDollarMonthly} from './dollar-monthly-browser.mjs';
import {verifyDollarFolio} from './dollar-folio-browser.mjs';
import {verifyEquityRegister} from './equity-register-browser.mjs';
import {verifyEtfWaterline} from './etf-waterline-browser.mjs';
import {verifyRealYieldAnatomy} from './real-yield-anatomy-browser.mjs';
import {verifyAuctionRegister} from './auction-register-browser.mjs';
import {verifyCotBalance} from './cot-balance-browser.mjs';
import {verifySupplyRoutes} from './eia-supply-routes-browser.mjs';
import {verifyDebtRegister} from './debt-register-browser.mjs';
import {verifyCpiHorizons} from './cpi-horizons-browser.mjs';
import {verifyReserveHinge} from './fed-reserve-hinge-browser.mjs';
import {verifyTradeLens} from './census-trade-lens-browser.mjs';
import {mkdir,stat} from 'node:fs/promises';
import path from 'node:path';
const base = process.env.SITE_URL || 'http://127.0.0.1:8000/';
async function verifyReadingEdge(page){
  await page.waitForFunction(()=>document.documentElement.style.getPropertyValue('--market-reading-edge')!=='');
  await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
  await page.waitForFunction(()=>!document.querySelector('[data-market-reading-edge]'));
  await page.evaluate(()=>{
    const heading=document.querySelector('main h1'),y=heading.getBoundingClientRect().top+scrollY-20;
    scrollTo({top:y,behavior:'instant'});
  });
  await page.waitForFunction(()=>document.querySelector('[data-market-reading-edge]:not([data-market-reading-hidden])'));
  assert.equal(await page.evaluate(()=>{
    const mast=document.querySelector('.market-nav'),edge=mast.getBoundingClientRect().bottom,style=getComputedStyle(mast);
    return style.backgroundColor==='rgba(0, 0, 0, 0)'&&style.boxShadow==='none'&&style.backdropFilter==='none'
      &&[...document.querySelectorAll('[data-market-reading-edge]:not([data-market-reading-hidden])')].every(el=>{
        const cut=parseFloat(el.style.getPropertyValue('--market-reading-cut')),r=el.getBoundingClientRect();
        return Math.abs(r.top+cut-edge)<=1.1;
      })&&[...document.body.children].filter(el=>getComputedStyle(el).position==='fixed').every(el=>getComputedStyle(el).clipPath==='none');
  }),true,'closed mast remains transparent; only foreground cuts meet its measured edge');
  await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
  await page.waitForFunction(()=>!document.querySelector('[data-market-reading-edge]'));
}

async function verifyExhibitionType(page,lang){
  const family=lang==='zh'?'Market Exhibition Script':'Market Navigation Tangerine';
  const result=await page.evaluate(async family=>{
    const title=document.querySelector('main h1'),style=getComputedStyle(title);
    const font=style.fontWeight+' '+style.fontSize+' "'+family+'"';
    const loaded=await document.fonts.load(font,title.textContent);
    const box=title.getBoundingClientRect(),range=document.createRange();
    range.selectNodeContents(title);
    const acceptable=[...range.getClientRects()].every(r=>r.left>=box.left-2&&r.right<=box.right+2&&r.left>=-1&&r.right<=innerWidth+1);
    const links=[...document.querySelectorAll('link[data-market-art]')];
    const matching=links.filter(l=>matchMedia(l.media).matches);
    const paint=document.querySelector('[class$="-paint"]')||document.body;
    const image=paint===document.body?getComputedStyle(paint,'::before').backgroundImage:getComputedStyle(paint).backgroundImage;
    const expected=matching.length===1&&image.includes(new URL(matching[0].href).pathname);
    return {family:style.fontFamily.includes(family),loaded:loaded.length>0&&document.fonts.check(font,title.textContent),acceptable,
      hints:links.length===2&&matching.length===1,expected};
  },family);
  assert.deepEqual(result,{family:true,loaded:true,acceptable:true,hints:true,expected:true},await page.title());
}

const browser = await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:["--no-sandbox","--disable-dev-shm-usage"]}:{})});
try {
  await mkdir('test-results',{recursive:true});
  for(const locale of ['zh-CN','en-US','ja-JP']){
    const page=await browser.newPage({locale});
    for(const route of ['', 'flows/', 'bonds/', 'curves/', 'futures/', 'equities/', 'cross-border/', 'portfolio/', 'options/', 'methodology/']){
      await page.goto(new URL(route,base).href);
      assert.equal(await page.locator('html').getAttribute('lang'),'en');
      await page.goto(new URL('zh/'+route,base).href);
      assert.equal(await page.locator('html').getAttribute('lang'),'zh-Hans');
      assert.equal(await page.evaluate(()=>localStorage.getItem('market-atlas-language')),null);
    }
    await page.close();
  }
  const context=await browser.newContext({locale:'en-US'});
  const root=path.resolve('docs');
  await context.route('https://finance.light-year.space/**',async route=>{
    const parsed=new URL(route.request().url());
    let file=path.resolve(root,'.'+decodeURIComponent(parsed.pathname));
    if(!file.startsWith(root+path.sep)&&file!==root)return route.fulfill({status:404,body:'not found'});
    try{if((await stat(file)).isDirectory())file=path.join(file,'index.html');await route.fulfill({path:file})}
    catch{return route.fulfill({status:404,body:'not found'})}
  });
  // A preference created by the portal is scoped to the parent domain.
  await context.addCookies([{name:'ly_language',value:'zh-CN',domain:'.light-year.space',path:'/',secure:true,sameSite:'Lax'}]);
  const publicPage=await context.newPage();
  await publicPage.goto('https://finance.light-year.space/');
  assert.equal(await publicPage.locator('html').getAttribute('lang'),'en');
  await publicPage.goto('https://finance.light-year.space/zh/');
  assert.equal(await publicPage.locator('html').getAttribute('lang'),'zh-Hans');
  await publicPage.locator('#language').click();
  assert.equal(publicPage.url(),'https://finance.light-year.space/');
  assert.equal(await publicPage.locator('html').getAttribute('lang'),'en');
  assert.equal((await context.cookies()).find(c=>c.name==='ly_language').value,'en');
  await publicPage.goto('https://finance.light-year.space/curves/');
  assert.equal(await publicPage.locator('html').getAttribute('lang'),'en');
  await context.close();

  // The entrance is scoped and visually checked independently of the existing
  // laboratories, using native language URLs and the same published files.
  for(const width of [320,360,390,430,768,820,1024,1440,1920]){
    for(const lang of ['en','zh']){
      const view=await browser.newPage({locale:'en-US',reducedMotion:'reduce',viewport:{width,height:844}});
      const errors=[];view.on('pageerror',e=>errors.push(e.message));
      const route=lang==='zh'?'zh/':'';
      assert.equal((await view.goto(new URL(route,base).href)).status(),200);
      assert.equal(await view.locator('html').getAttribute('lang'),lang==='zh'?'zh-Hans':'en');
      assert.equal(await view.locator('#market-research-style').count(),1);
      assert.equal(await view.evaluate(()=>getComputedStyle(document.body,'::before').position),'fixed');
      assert.equal(await view.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
      await view.evaluate(()=>document.fonts.ready);
      assert.equal(await view.locator('.snapshot').evaluate(e=>getComputedStyle(e).animationName),'none');
      assert.equal(await view.locator('.snapshot-date').innerText().then(t=>t.includes('2026-12-31')),true);
      assert.equal(await view.locator('.snapshot-points circle').count(),10);
      assert.deepEqual(await view.locator('.snapshot-metrics dd').allTextContents(),['4.98%','5.21%','+23 bp']);
      assert.deepEqual(await view.locator('#market-data .data-row').evaluateAll(a=>a.map(e=>e.getAttribute('href'))),['curves/','cross-border/']);
      assert.deepEqual(await view.locator('#labs .lab').evaluateAll(a=>a.map(e=>e.getAttribute('href'))),['flows/','bonds/','equities/','futures/','options/','portfolio/']);
      assert.equal(await view.locator('#method a').getAttribute('href'),'methodology/');
      assert.match(await view.locator('.cross-strip p').innerText(),lang==='zh'?/2026年10月/:/Oct 2026/);
      assert.equal(await view.evaluate(()=>getComputedStyle(document.body,'::before').backgroundImage.includes(matchMedia('(orientation: portrait)').matches?'/assets/capital-currents-portrait.webp':'/assets/capital-currents.webp')),true);
      await verifyExhibitionType(view,lang);
      assert.equal(await view.locator('#motion').getAttribute('aria-pressed'),'true');
      assert.equal(await view.locator('#labs .labs').evaluate(e=>getComputedStyle(e).gridTemplateColumns.split(' ').length),width<=760?1:2);
      assert.equal(await view.locator('.market-illustration img').evaluate(async i=>{await i.decode();const r=i.getBoundingClientRect();return i.naturalWidth===1774&&i.naturalHeight===887&&Math.abs(r.width/r.height-2)<.025&&getComputedStyle(i).objectFit==='contain'}),true);
      assert.equal(await view.locator('.market-illustration figcaption small').innerText(),lang==='zh'?'原创插画 · 非市场数据':'Original illustration · not market data');
      if([390,820,1440].includes(width)){
        await verifyReadingEdge(view);
        await view.evaluate(()=>window.scrollTo(0,0));
        await view.screenshot({path:'test-results/market-'+width+'-'+lang+'.png',animations:'disabled'});
        await view.evaluate(()=>window.scrollTo(0,document.querySelector('#market-data').getBoundingClientRect().top+scrollY-12));
        await view.screenshot({path:'test-results/market-register-'+width+'-'+lang+'.png',animations:'disabled'});
        if([390,1440].includes(width)){
          await view.locator('#method').scrollIntoViewIfNeeded();
          await view.screenshot({path:'test-results/market-reference-'+width+'-'+lang+'.png',animations:'disabled'});
        }
      }
      if(width===390){
        assert.ok((await view.locator('.mast').boundingBox()).height<100);
        await view.locator('#menu-toggle').click();
        assert.equal(await view.locator('#menu-toggle').getAttribute('aria-expanded'),'true');
        assert.ok(await view.locator('#nav').isVisible());
        await view.keyboard.press('Escape');
        assert.equal(await view.locator('#menu-toggle').getAttribute('aria-expanded'),'false');
      }
      if(width===390||width===1440){
        await view.locator('.snapshot .obs-foot a').click();
        await view.waitForURL(/\/curves\/$/);
        assert.equal(await view.locator('#spread-a').innerText(),'+23 bp');
        assert.equal(await view.locator('#market-research-style').count(),0);
      }
      assert.deepEqual(errors,[]);
      await view.close();
    }
  }

  // Approved homepage artwork has real independent motion rather than a static background.
  {
    const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'no-preference'});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto(base);
    const frame=()=>page.locator('#currents').evaluate(c=>c.toDataURL());
    const first=await frame();await page.waitForTimeout(500);
    assert.notEqual(await frame(),first,'Painted light paths should visibly move');
    await page.locator('#motion').click();
    const stopped=await frame();await page.waitForTimeout(200);
    assert.equal(await frame(),stopped,'Motion pause should freeze the canvas');
    await page.locator('#language').click();
    assert.equal(await page.locator('html').getAttribute('lang'),'zh-Hans');
    assert.match(await page.locator('#motion-label').innerText(),/恢复光流/);
    assert.match(page.url(),/\/zh\/$/);
    await page.evaluate(()=>window.scrollTo(0,700));
    assert.equal((await page.locator('#currents').boundingBox()).y,0);
    assert.deepEqual(errors,[]);
    await page.close();
  }

  // The equity orchard's light is independent of return calculations.
  for(const {width,height,lang} of [{width:1440,height:900,lang:'en'},{width:390,height:844,lang:'zh'}]){
    const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto(new URL((lang==='zh'?'zh/':'')+'equities/',base).href);
    const toggle=page.locator('#equity-orchard-motion'),paint=page.locator('.equity-orchard-paint'),canvas=page.locator('#equity-orchard-lights');
    const matrix=()=>paint.evaluate(e=>getComputedStyle(e).transform),frame=()=>canvas.evaluate(e=>e.toDataURL());
    assert.equal(await toggle.getAttribute('aria-pressed'),'true');
    await toggle.click();await page.waitForTimeout(320);
    const moving=await matrix(),movingFrame=await frame();await page.waitForTimeout(550);
    assert.notEqual(await matrix(),moving);assert.notEqual(await frame(),movingFrame);
    await toggle.click();await page.waitForFunction(()=>document.body.dataset.motion==='paused');
    await page.evaluate(async()=>{await Promise.all(document.getAnimations().filter(a=>a.animationName==='orchard-breeze').map(a=>a.ready));await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))});
    const frozen=await matrix(),frozenFrame=await frame();await page.waitForTimeout(320);
    assert.equal(await matrix(),frozen);assert.equal(await frame(),frozenFrame);
    await page.evaluate(()=>scrollTo(0,document.querySelector('#equity-chart').offsetTop));
    assert.equal((await page.locator('.equity-orchard-world').boundingBox()).y,0);
    await page.locator('#scenario').selectOption('same-day');
    assert.equal(await page.locator('#cash-return').innerText(),'-0.25%');
    await page.locator('#language').click();
    assert.equal(await page.locator('#cash-return').innerText(),'-0.25%');
    assert.equal(await toggle.getAttribute('aria-pressed'),'true');
    assert.deepEqual(errors,[]);await page.close();
  }

  // The flow observatory's river light is independent of ledger inputs.
  for(const {width,height,lang} of [{width:1440,height:900,lang:'en'},{width:390,height:844,lang:'zh'}]){
    const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto(new URL((lang==='zh'?'zh/':'')+'flows/',base).href);
    const toggle=page.locator('#flow-river-motion'),paint=page.locator('.flow-river-paint'),canvas=page.locator('#flow-river-lights');
    const matrix=()=>paint.evaluate(e=>getComputedStyle(e).transform),frame=()=>canvas.evaluate(e=>e.toDataURL());
    assert.equal(await toggle.getAttribute('aria-pressed'),'true');
    await toggle.click();await page.waitForTimeout(320);
    const moving=await matrix(),movingFrame=await frame();await page.waitForTimeout(550);
    assert.notEqual(await matrix(),moving);assert.notEqual(await frame(),movingFrame);
    await toggle.click();await page.waitForFunction(()=>document.body.dataset.motion==='paused');
    await page.evaluate(async()=>{await Promise.all(document.getAnimations().filter(a=>a.animationName==='river-drift').map(a=>a.ready));await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))});
    const frozen=await matrix(),frozenFrame=await frame();await page.waitForTimeout(320);
    assert.equal(await matrix(),frozen);assert.equal(await frame(),frozenFrame);
    await page.evaluate(()=>scrollTo(0,document.querySelector('#bridge').offsetTop));
    assert.equal((await page.locator('.flow-river-world').boundingBox()).y,0);
    await page.locator('#scenario').selectOption('missing');
    assert.equal(await page.locator('#gap').innerText(),'—');
    assert.equal(await page.locator('#bridge rect').count(),0);
    await page.locator('#scenario').selectOption('residual');
    assert.equal(await page.locator('#gap').innerText(),'+1');
    await page.locator('#language').click();
    assert.equal(await page.locator('#gap').innerText(),'+1');
    assert.equal(await toggle.getAttribute('aria-pressed'),'true');
    assert.deepEqual(errors,[]);await page.close();
  }

  // Portfolio's shared night sky is independent of correlation and stress.
  for(const {width,height,lang} of [{width:1440,height:900,lang:'en'},{width:390,height:844,lang:'zh'}]){
    const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto(new URL((lang==='zh'?'zh/':'')+'portfolio/',base).href);
    const toggle=page.locator('#portfolio-sky-motion'),paint=page.locator('.portfolio-sky-paint'),canvas=page.locator('#portfolio-sky-lights');
    const matrix=()=>paint.evaluate(e=>getComputedStyle(e).transform),frame=()=>canvas.evaluate(e=>e.toDataURL());
    assert.equal(await toggle.getAttribute('aria-pressed'),'true');
    await toggle.click();await page.waitForTimeout(320);
    const moving=await matrix(),movingFrame=await frame();await page.waitForTimeout(550);
    assert.notEqual(await matrix(),moving);assert.notEqual(await frame(),movingFrame);
    await toggle.click();await page.waitForFunction(()=>document.body.dataset.motion==='paused');
    await page.evaluate(async()=>{await Promise.all(document.getAnimations().filter(a=>a.animationName==='portfolio-aurora').map(a=>a.ready));await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))});
    const frozen=await matrix(),frozenFrame=await frame();await page.waitForTimeout(320);
    assert.equal(await matrix(),frozen);assert.equal(await frame(),frozenFrame);
    await page.evaluate(()=>scrollTo(0,document.querySelector('#risk-chart').offsetTop));
    assert.equal((await page.locator('.portfolio-sky-world').boundingBox()).y,0);
    await page.locator('[data-risk="offset"]').click();
    assert.equal(await page.locator('#risk-sigma').innerText(),'0.00%');
    assert.equal(await page.locator('#risk-stress').innerText(),'−30.00%');
    await page.locator('#language').click();
    assert.equal(await page.locator('#risk-sigma').innerText(),'0.00%');
    assert.equal(await toggle.getAttribute('aria-pressed'),'true');
    assert.deepEqual(errors,[]);await page.close();
  }

  // Futures covenant painting and independent wind, not price or cash signals.
  for(const {width,height,lang} of [{width:1440,height:900,lang:'en'},{width:390,height:844,lang:'zh'}]){
    const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto(new URL((lang==='zh'?'zh/':'')+'futures/',base).href);
    const toggle=page.locator('#futures-covenant-motion'),paint=page.locator('.futures-covenant-paint'),canvas=page.locator('#futures-covenant-lights');
    const matrix=()=>paint.evaluate(e=>getComputedStyle(e).transform),frame=()=>canvas.evaluate(e=>e.toDataURL());
    assert.equal(await toggle.getAttribute('aria-pressed'),'true');
    const asset=()=>paint.evaluate(e=>getComputedStyle(e).backgroundImage);
    assert.match(await asset(),width<height?/futures-covenant-portrait\.webp/:/futures-covenant-landscape\.webp/);
    await toggle.click();await page.waitForTimeout(320);
    const moving=await matrix(),movingFrame=await frame();await page.waitForTimeout(550);
    assert.notEqual(await matrix(),moving);assert.notEqual(await frame(),movingFrame);
    await toggle.click();await page.waitForFunction(()=>document.body.dataset.motion==='paused');
    await page.evaluate(async()=>{await Promise.all(document.getAnimations().filter(a=>a.animationName==='covenant-wind').map(a=>a.ready));await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))});
    const frozen=await matrix(),frozenFrame=await frame();await page.waitForTimeout(320);
    assert.equal(await matrix(),frozen);assert.equal(await frame(),frozenFrame);
    await page.evaluate(()=>scrollTo(0,document.querySelector('#margin-chart').offsetTop));
    assert.equal((await page.locator('.futures-covenant-world').boundingBox()).y,0);
    await page.selectOption('#scenario','unfunded');
    assert.equal(await page.locator('#owed-cash').innerText(),'700.00');
    assert.equal(await page.locator('#margin-rows tr').count(),2);
    await page.locator('#language').click();
    assert.equal(await page.locator('#owed-cash').innerText(),'700.00');
    assert.equal(await toggle.getAttribute('aria-pressed'),'true');
    await page.setViewportSize({width:height,height:width});
    assert.match(await asset(),width<height?/futures-covenant-landscape\.webp/:/futures-covenant-portrait\.webp/);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
    assert.deepEqual(errors,[]);await page.close();
  }

  // Methodology art is independent of the original evidence and source links.
  for(const {width,height,lang} of [{width:1440,height:900,lang:'en'},{width:390,height:844,lang:'zh'}]){
    const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto(new URL((lang==='zh'?'zh/':'')+'methodology/',base).href);
    const toggle=page.locator('#method-measure-motion'),paint=page.locator('.method-measure-paint'),canvas=page.locator('#method-measure-lights');
    const matrix=()=>paint.evaluate(e=>getComputedStyle(e).transform),frame=()=>canvas.evaluate(e=>e.toDataURL());
    assert.equal(await toggle.getAttribute('aria-pressed'),'true');
    const asset=()=>paint.evaluate(e=>getComputedStyle(e).backgroundImage);
    assert.match(await asset(),width<height?/method-measure-portrait\.webp/:/method-measure-landscape\.webp/);
    assert.equal(await page.locator('.article dt').count(),7);assert.equal(await page.locator('.article dd').count(),7);
    assert.equal(await page.locator('.formula').innerText(),'105 = 100 − 3 + 8 + 0');
    await toggle.click();await page.waitForTimeout(320);
    const moving=await matrix(),movingFrame=await frame();await page.waitForTimeout(550);
    assert.notEqual(await matrix(),moving);assert.notEqual(await frame(),movingFrame);
    await toggle.click();await page.waitForFunction(()=>document.body.dataset.motion==='paused');
    await page.evaluate(async()=>{await Promise.all(document.getAnimations().filter(a=>a.animationName==='measure-breath').map(a=>a.ready));await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))});
    const frozen=await matrix(),frozenFrame=await frame();await page.waitForTimeout(320);
    assert.equal(await matrix(),frozen);assert.equal(await frame(),frozenFrame);
    await page.evaluate(()=>scrollTo(0,document.querySelector('.article dl').offsetTop));
    assert.equal((await page.locator('.method-measure-world').boundingBox()).y,0);
    await page.locator('#language').click();
    assert.equal(await page.locator('.article dt').count(),7);
    assert.equal(await page.locator('.formula').innerText(),'105 = 100 − 3 + 8 + 0');
    assert.equal(await toggle.getAttribute('aria-pressed'),'true');
    await page.setViewportSize({width:height,height:width});
    assert.match(await asset(),width<height?/method-measure-landscape\.webp/:/method-measure-portrait\.webp/);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
    assert.equal(await page.locator('.evidence-row').count(),20);
    assert.equal(await page.locator('[data-evidence-link=download]').count(),24);
    assert.equal(await page.locator('#synthetic-labs a').count(),6);
    assert.equal(await page.locator('#future-sources a').count(),1);
    await page.locator('a.evidence-entry').click();
    await page.waitForURL(/#evidence-index$/);
    await page.waitForFunction(()=>document.querySelector('#evidence-index').getBoundingClientRect().top>=document.querySelector('.market-nav').getBoundingClientRect().bottom-2);
    await page.locator('.evidence-directory a[href="#evidence-commodity"]').click();
    await page.waitForURL(/#evidence-commodity$/);
    await page.waitForFunction(()=>document.querySelector('#evidence-commodity').getBoundingClientRect().top>=document.querySelector('.market-nav').getBoundingClientRect().bottom-2);
    // Search cross-language, combine category, show empty state, restore
    // all 20 rows and 24 download links, preserving the current motion choice.
    await page.locator('#evidence-query').fill('ＢＬＳ 劳动力');
    assert.deepEqual(await page.locator('.evidence-row:visible').evaluateAll(rows=>rows.map(r=>r.dataset.evidenceKey)),['bls-labor']);
    assert.equal(await page.locator('[data-evidence-link=download]:visible').count(),1);
    assert.match(await page.locator('#evidence-count').innerText(),/1 \/ 20/);
    const beforeLanguage=await page.locator('html').getAttribute('lang');
    await page.locator('#language').click();
    assert.notEqual(await page.locator('html').getAttribute('lang'),beforeLanguage);
    assert.equal(await page.locator('#evidence-query').inputValue(),'ＢＬＳ 劳动力');
    assert.equal(await page.locator('.evidence-row:visible').count(),1);
    await page.locator('#language').click();
    await page.locator('#evidence-category').selectOption('commodity');
    assert.equal(await page.locator('.evidence-row:visible').count(),0);
    assert.equal(await page.locator('#evidence-empty').isVisible(),true);
    await page.locator('#evidence-reset').press('Enter');
    assert.equal(await page.locator('#evidence-query').inputValue(),'');
    assert.equal(await page.locator('.evidence-row:visible').count(),20);
    assert.equal(await page.locator('[data-evidence-link=download]:visible').count(),24);
    // Cross-language search by exact source filename and Chinese topic.
    await page.locator('#evidence-query').fill('fed-h10-monthly-indices.csv 美元');
    assert.deepEqual(await page.locator('.evidence-row:visible').evaluateAll(rows=>rows.map(r=>r.dataset.evidenceKey)),['dollar-monthly']);
    assert.equal(await page.locator('[data-evidence-link=download]:visible').count(),1);
    await page.locator('#evidence-query').fill('japan-mof-weekly.csv');
    assert.deepEqual(await page.locator('.evidence-row:visible').evaluateAll(rows=>rows.map(r=>r.dataset.evidenceKey)),['japan-mof']);
    await page.locator('.evidence-directory a[href="#evidence-commodity"]').click();
    assert.equal(await page.locator('#evidence-query').inputValue(),'');
    assert.equal(await page.locator('#evidence-commodity').isVisible(),true);
    assert.equal(await page.locator('.evidence-row:visible').count(),20);
    assert.equal(await toggle.getAttribute('aria-pressed'),'true');
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
    const studyURLs=await page.locator('[data-evidence-link=study]').evaluateAll(nodes=>nodes.map(n=>n.href));
    for(const href of studyURLs){
      const target=new URL(href);
      assert.equal(target.pathname.startsWith('/zh/'),lang==='en');
      const result=await page.request.get(target.href);assert.equal(result.status(),200);
      assert.ok((await result.text()).includes('id="'+target.hash.slice(1)+'"'));
    }
    const csvURLs=await page.locator('[data-evidence-link=download]').evaluateAll(nodes=>nodes.map(n=>n.href));
    for(const href of csvURLs){const result=await page.request.get(href);assert.equal(result.status(),200);assert.ok((await result.text()).includes(','));}
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
    assert.deepEqual(errors,[]);await page.close();
  }

  // Option art is independent of the synthetic calculation and can be frozen.
  for(const {width,height,lang} of [{width:1440,height:900,lang:'en'},{width:390,height:844,lang:'zh'}]){
    const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto(new URL((lang==='zh'?'zh/':'')+'options/',base).href);
    const toggle=page.locator('#option-futures-motion'),paint=page.locator('.option-futures-paint'),canvas=page.locator('#option-futures-lights');
    const matrix=()=>paint.evaluate(e=>getComputedStyle(e).transform),frame=()=>canvas.evaluate(e=>e.toDataURL());
    assert.equal(await toggle.getAttribute('aria-pressed'),'true');
    await toggle.click();await page.waitForTimeout(320);
    const moving=await matrix(),movingFrame=await frame();await page.waitForTimeout(550);
    assert.notEqual(await matrix(),moving);assert.notEqual(await frame(),movingFrame);
    await toggle.click();await page.waitForFunction(()=>document.body.dataset.motion==='paused');
    await page.evaluate(async()=>{await Promise.all(document.getAnimations().filter(a=>a.animationName==='option-horizon').map(a=>a.ready));await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))});
    const frozen=await matrix(),frozenFrame=await frame();await page.waitForTimeout(320);
    assert.equal(await matrix(),frozen);assert.equal(await frame(),frozenFrame);
    await page.evaluate(()=>scrollTo(0,document.querySelector('#opt-chart').offsetTop));
    assert.equal((await page.locator('.option-futures-world').boundingBox()).y,0);
    await page.locator('[data-option-scenario="inMoney"]').click();
    assert.equal(await page.locator('#opt-call-net').innerText(),'−$200.00');
    await page.locator('#language').click();
    assert.equal(await page.locator('#opt-call-net').innerText(),'−$200.00');
    assert.equal(await toggle.getAttribute('aria-pressed'),'true');
    assert.deepEqual(errors,[]);await page.close();
  }

  // TIC has its own independent original landscape/portrait painting and
  // moving decorative tide layer. Neither motion nor language affects data.
  for(const view of [{width:1440,height:900,lang:'en'},{width:390,height:844,lang:'zh'},{width:820,height:1180,lang:'en'}]){
    const {width,height,lang}=view;
    const page=await browser.newPage({viewport:{width,height},reducedMotion:'no-preference'});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto(new URL((lang==='zh'?'zh/':'')+'cross-border/',base).href);
    await page.waitForFunction(()=>document.body.dataset.motion==='playing');
    const canvas=page.locator('#tide-luminescence'),paint=page.locator('.tide-paint');
    const frame=()=>canvas.evaluate(c=>c.toDataURL());
    const matrix=()=>paint.evaluate(e=>getComputedStyle(e).transform);
    const src=await paint.evaluate(e=>getComputedStyle(e).backgroundImage);
    assert.match(src,width<height?/tic-tides-portrait\.webp/:/tic-tides-landscape\.webp/);
    const image=await page.evaluate(async src=>{const img=new Image();img.src=src.match(/url\(["']?(.*?)["']?\)/)[1];await img.decode();return [img.naturalWidth,img.naturalHeight]},src);
    assert.deepEqual(image,width<height?[1024,1536]:[1672,941]);
    const initial=await frame(),initialMatrix=await matrix();
    await page.waitForTimeout(600);
    assert.notEqual(await frame(),initial,'Tidal light layer must move independently');
    assert.notEqual(await matrix(),initialMatrix,'Painted wave field must actually move');
    await page.locator('#tide-motion').click();
    await page.evaluate(async()=>{await Promise.all(document.getAnimations().filter(a=>a.animationName==='tide-drift').map(a=>a.ready));await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))});
    const still=await frame(),stillMatrix=await matrix();
    const header=await page.locator('header.market-nav').evaluate(e=>getComputedStyle(e).backgroundColor);
    assert.equal(header,'rgba(0, 0, 0, 0)');
    await page.waitForTimeout(300);
    assert.equal(await frame(),still);
    assert.equal(await matrix(),stillMatrix);
    const worldBefore=await page.locator('.tide-world').boundingBox();
    await page.evaluate(()=>scrollTo(0,document.querySelector('.tic-plots').offsetTop));
    const worldAfter=await page.locator('.tide-world').boundingBox();
    assert.deepEqual(worldAfter,worldBefore,'Art remains fixed as reading text scrolls');
    assert.equal(await matrix(),stillMatrix);
    assert.equal(await page.locator('#tic-net').innerText(),'+191.727');
    await page.locator('#tic-all').click();
    assert.equal(await page.locator('#tic-change').innerText(),'+15,299.517');
    assert.equal(await page.locator('#tic-class-rows tr').count(),5);
    await page.locator('#language').click();
    assert.equal(await page.locator('#tic-rows tr').count(),45);
    assert.equal(await page.locator('#tide-motion').getAttribute('aria-pressed'),'true');
    await page.locator('#tide-motion').click();
    await page.waitForTimeout(300);
    assert.notEqual(await frame(),still);
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.waitForFunction(()=>document.body.dataset.motion==='paused');
    await page.evaluate(async()=>{await Promise.all(document.getAnimations().filter(a=>a.animationName==='tide-drift').map(a=>a.ready));await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))});
    const reducedFrame=await frame(),reducedMatrix=await matrix();
    await page.waitForTimeout(300);
    assert.equal(await frame(),reducedFrame);
    assert.equal(await matrix(),reducedMatrix);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    assert.deepEqual(errors,[]);
    await page.close();
    const fresh=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
    await fresh.goto(new URL((lang==='zh'?'zh/':'')+'cross-border/',base).href);
    assert.equal(await fresh.locator('#tide-motion').getAttribute('aria-pressed'),'true');
    const frozen=await fresh.locator('#tide-luminescence').evaluate(c=>c.toDataURL());
    await fresh.waitForTimeout(250);
    assert.equal(await fresh.locator('#tide-luminescence').evaluate(c=>c.toDataURL()),frozen);
    await fresh.close();
  }

  // Bond-only armillary and lanterns: separate art motion, data and pause.
  for(const {width,height,lang} of [{width:1440,height:900,lang:'en'},{width:390,height:844,lang:'zh'},{width:820,height:1180,lang:'en'}]){
    const page=await browser.newPage({viewport:{width,height},reducedMotion:'no-preference'});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto(new URL((lang==='zh'?'zh/':'')+'bonds/',base).href);
    await page.waitForFunction(()=>document.body.dataset.motion==='playing');
    const canvas=page.locator('#bond-time-lights'),paint=page.locator('.bond-time-paint');
    const frame=()=>canvas.evaluate(c=>c.toDataURL());
    const matrix=()=>paint.evaluate(e=>getComputedStyle(e).transform);
    const asset=()=>paint.evaluate(e=>getComputedStyle(e).backgroundImage);
    assert.match(await asset(),width<height?/bond-time-portrait\.webp/:/bond-time-landscape\.webp/);
    const initial=await frame(),initialMatrix=await matrix();
    await page.waitForTimeout(650);
    assert.notEqual(await frame(),initial);
    assert.notEqual(await matrix(),initialMatrix);
    await page.locator('#bond-time-motion').click();
    const settle=()=>page.evaluate(async()=>{await Promise.all(document.getAnimations().filter(a=>a.animationName==='bond-starlight').map(a=>a.ready));await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))});
    await settle();
    const still=await frame(),stillMatrix=await matrix();
    await page.waitForTimeout(300);
    assert.equal(await frame(),still);assert.equal(await matrix(),stillMatrix);
    const world=await page.locator('.bond-time-world').boundingBox();
    await page.evaluate(()=>scrollTo(0,document.querySelector('.bond-work').offsetTop));
    assert.deepEqual(await page.locator('.bond-time-world').boundingBox(),world);
    assert.equal(await page.locator('header.market-nav').evaluate(e=>getComputedStyle(e).backgroundColor),'rgba(0, 0, 0, 0)');
    assert.equal(await page.locator('#price').innerText(),'1,000.00');
    await page.locator('#zero-bond').click();assert.equal(await page.locator('#macaulay').innerText(),'10.00');
    await page.fill('#yield','0');assert.equal(await page.locator('#price').innerText(),'1,000.00');
    await page.fill('#face','');assert.equal(await page.locator('#price').innerText(),'—');
    assert.equal(await page.locator('#bond-message').getAttribute('data-state'),'error');
    await page.locator('#reset-bond').click();assert.equal(await page.locator('#exact').innerText(),'-4.38%');
    await page.locator('#language').click();assert.equal(await page.locator('#price').innerText(),'1,000.00');
    assert.equal(await page.locator('#bond-time-motion').getAttribute('aria-pressed'),'true');
    await page.locator('#bond-time-motion').click();
    await page.waitForTimeout(300);assert.notEqual(await frame(),still);
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.waitForFunction(()=>document.body.dataset.motion==='paused');await settle();
    const quiet=await frame(),quietMatrix=await matrix();await page.waitForTimeout(250);
    assert.equal(await frame(),quiet);assert.equal(await matrix(),quietMatrix);
    await page.setViewportSize({width:height,height:width});
    assert.match(await asset(),height<width?/bond-time-portrait\.webp/:/bond-time-landscape\.webp/);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
    assert.deepEqual(errors,[]);
    await page.close();
  }

  // Research rooms: all existing native-language interior routes, not the entrance.
  for(const width of [320,390,430,820,1440,1920]){
    for(const lang of ['en','zh']){
      const page=await browser.newPage({locale:'en-US',reducedMotion:'reduce',viewport:{width,height:900}});
      const errors=[];page.on('pageerror',e=>errors.push(e.message));
      for(const room of ['flows','bonds','curves','futures','equities','cross-border','portfolio','options','methodology']){
        const route=(lang==='zh'?'zh/':'')+room+'/';
        assert.equal((await page.goto(new URL(route,base).href)).status(),200);
        assert.equal(await page.locator('html').getAttribute('lang'),lang==='zh'?'zh-Hans':'en');
        await page.evaluate(()=>document.fonts.ready);
        await verifyExhibitionType(page,lang);
        if(room==='curves'){
          assert.ok(await page.locator('body.curve-room').count());
          assert.match(await page.evaluate(()=>getComputedStyle(document.body,'::before').backgroundImage),width<900?/yield-arcs-portrait\.webp/:/yield-arcs\.webp/);
          assert.equal(await page.locator('#yield-atmosphere').evaluate(e=>getComputedStyle(e).position),'fixed');
          assert.equal(await page.locator('#curve-motion').getAttribute('aria-pressed'),'true');
        }else if(room==='bonds'){
          assert.equal(await page.locator('body.bond-time-room').count(),1);
          assert.equal(await page.locator('.bond-time-world').evaluate(e=>getComputedStyle(e).position),'fixed');
          const painted=await page.locator('.bond-time-paint').evaluate(e=>getComputedStyle(e).backgroundImage);
          assert.match(painted,width<900?/bond-time-portrait\.webp/:/bond-time-landscape\.webp/);
          assert.equal(await page.locator('#bond-time-motion').getAttribute('aria-pressed'),'true');
          assert.equal(await page.locator('#price').innerText(),'1,000.00');
        }else if(room==='cross-border'){
          assert.equal(await page.locator('body.tide-room').count(),1);
          assert.equal(await page.locator('.tide-world').evaluate(e=>getComputedStyle(e).position),'fixed');
          const painted=await page.locator('.tide-paint').evaluate(e=>getComputedStyle(e).backgroundImage);
          assert.match(painted,width<900?/tic-tides-portrait\.webp/:/tic-tides-landscape\.webp/);
          assert.equal(await page.locator('#tide-motion').getAttribute('aria-pressed'),'true');
          assert.equal(await page.locator('#tic-start option').count(),45);
        }else if(room==='options'){
          assert.equal(await page.locator('body.option-futures-room').count(),1);
          assert.equal(await page.locator('.option-futures-world').evaluate(e=>getComputedStyle(e).position),'fixed');
          const painted=await page.locator('.option-futures-paint').evaluate(e=>getComputedStyle(e).backgroundImage);
          assert.match(painted,width<900?/option-futures-portrait\.webp/:/option-futures-landscape\.webp/);
          assert.equal(await page.locator('#option-futures-motion').getAttribute('aria-pressed'),'true');
          assert.equal(await page.locator('#opt-call-net').innerText(),'−$600.00');
        }else if(room==='futures'){
          assert.equal(await page.locator('body.futures-covenant-room').count(),1);
          assert.equal(await page.locator('.futures-covenant-world').evaluate(e=>getComputedStyle(e).position),'fixed');
          const painted=await page.locator('.futures-covenant-paint').evaluate(e=>getComputedStyle(e).backgroundImage);
          assert.match(painted,width<900?/futures-covenant-portrait\.webp/:/futures-covenant-landscape\.webp/);
          assert.equal(await page.locator('#futures-covenant-motion').getAttribute('aria-pressed'),'true');
          assert.equal(await page.locator('#added-cash').innerText(),'700.00');
        }else if(room==='methodology'){
          assert.equal(await page.locator('body.method-measure-room').count(),1);
          assert.equal(await page.locator('.method-measure-world').evaluate(e=>getComputedStyle(e).position),'fixed');
          const painted=await page.locator('.method-measure-paint').evaluate(e=>getComputedStyle(e).backgroundImage);
          assert.match(painted,width<900?/method-measure-portrait\.webp/:/method-measure-landscape\.webp/);
          assert.equal(await page.locator('#method-measure-motion').getAttribute('aria-pressed'),'true');
          assert.equal(await page.locator('.article dt').count(),7);
          assert.equal(await page.locator('.formula').innerText(),'105 = 100 − 3 + 8 + 0');
        }else if(room==='equities'){
          assert.equal(await page.locator('body.equity-orchard-room').count(),1);
          assert.equal(await page.locator('.equity-orchard-world').evaluate(e=>getComputedStyle(e).position),'fixed');
          const painted=await page.locator('.equity-orchard-paint').evaluate(e=>getComputedStyle(e).backgroundImage);
          assert.match(painted,width<900?/equity-orchard-portrait\.webp/:/equity-orchard-landscape\.webp/);
          assert.equal(await page.locator('#equity-orchard-motion').getAttribute('aria-pressed'),'true');
          assert.equal(await page.locator('#reinvest-return').innerText(),'+7.14%');
        }else if(room==='flows'){
          assert.equal(await page.locator('body.flow-river-room').count(),1);
          assert.equal(await page.locator('.flow-river-world').evaluate(e=>getComputedStyle(e).position),'fixed');
          const painted=await page.locator('.flow-river-paint').evaluate(e=>getComputedStyle(e).backgroundImage);
          assert.match(painted,width<900?/flow-river-portrait\.webp/:/flow-river-landscape\.webp/);
          assert.equal(await page.locator('#flow-river-motion').getAttribute('aria-pressed'),'true');
          assert.equal(await page.locator('#gap').innerText(),'0');
        }else if(room==='portfolio'){
          assert.equal(await page.locator('body.portfolio-sky-room').count(),1);
          assert.equal(await page.locator('.portfolio-sky-world').evaluate(e=>getComputedStyle(e).position),'fixed');
          const painted=await page.locator('.portfolio-sky-paint').evaluate(e=>getComputedStyle(e).backgroundImage);
          assert.match(painted,width<900?/portfolio-sky-portrait\.webp/:/portfolio-sky-landscape\.webp/);
          assert.equal(await page.locator('#portfolio-sky-motion').getAttribute('aria-pressed'),'true');
          assert.equal(await page.locator('#risk-sigma').innerText(),'10.58%');
        }else{
          assert.equal(await page.evaluate(()=>getComputedStyle(document.body).getPropertyValue('--market-lab-paper').trim()),'#e4edf7',room);
          assert.equal(await page.locator('.tide-world,.bond-time-world,.option-futures-world,.portfolio-sky-world,.flow-river-world,.equity-orchard-world,.futures-covenant-world,.method-measure-world').count(),0);
        }
        assert.equal(await page.evaluate(()=>getComputedStyle(document.body,'::before').position),'fixed');
        assert.ok(await page.locator('h1').isVisible());
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,`${route} ${width}`);
        if(width<=390)assert.ok((await page.locator('nav').boundingBox()).height<135);
        if([390,820,1440].includes(width)){
          await page.screenshot({path:`test-results/research-${room}-${lang}-${width}.png`,animations:'disabled'});
          if(room!=='methodology'){
            const chart=page.locator('main .chart').first();
            assert.ok(await chart.isVisible());
            await chart.scrollIntoViewIfNeeded();
            await page.screenshot({path:`test-results/research-${room}-chart-${lang}-${width}.png`,animations:'disabled'});
          }
        }
      }
      await page.goto(new URL(lang==='zh'?'zh/':'',base).href);
      assert.equal(await page.evaluate(()=>getComputedStyle(document.body).getPropertyValue('--market-lab-paper').trim()),'');
      assert.deepEqual(errors,[]);
      await page.close();
    }
  }

  // Evidence catalogue independently supports all common widths, with
  // native links/fallback intact even with scripts disabled.
  for(const width of [320,390,820,1440]){
    for(const lang of ['en','zh']){
      const page=await browser.newPage({viewport:{width,height:844},reducedMotion:'reduce'});
      const errors=[];page.on('pageerror',e=>errors.push(e.message));
      await page.goto(new URL((lang==='zh'?'zh/':'')+'methodology/#evidence-index',base).href);
      await page.locator('#evidence-search').waitFor({state:'visible'});
      const stored=await page.evaluate(()=>Object.entries(localStorage));
      await page.locator('#evidence-query').fill('EIA 原油');
      assert.deepEqual(new Set(await page.locator('.evidence-row:visible').evaluateAll(rows=>rows.map(r=>r.dataset.evidenceKey))),new Set(['eia-supply','eia-crude']));
      assert.equal(await page.locator('[data-evidence-link=download]:visible').count(),2);
      await page.locator('#evidence-category').selectOption('rates');
      assert.equal(await page.locator('#evidence-empty').isVisible(),true);
      assert.equal(await page.locator('.evidence-row:visible').count(),0);
      await page.locator('#evidence-reset').press('Enter');
      assert.equal(await page.locator('.evidence-row:visible').count(),20);
      assert.equal(await page.locator('[data-evidence-link=download]:visible').count(),24);
      assert.deepEqual(await page.evaluate(()=>Object.entries(localStorage)),stored);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
      if(width===390||width===1440)await page.locator('#evidence-search').screenshot({path:'test-results/evidence-search-'+lang+'-'+width+'.png',animations:'disabled'});
      assert.deepEqual(errors,[]);await page.close();
    }
  }
  for(const prefix of ['','zh/']){
    const page=await browser.newPage({javaScriptEnabled:false,viewport:{width:390,height:844}});
    await page.goto(new URL(prefix+'methodology/#evidence-index',base).href);
    assert.equal(await page.locator('#evidence-search').isVisible(),false);
    assert.equal(await page.locator('.evidence-row:visible').count(),20);
    assert.equal(await page.locator('[data-evidence-link=download]:visible').count(),24);
    await page.close();
  }
  // Native folio contents: real clicks and fragments, measured mast clearance,
  // return links, keyboard focus, language switch and unchanged lab state.
  const chapterRooms={
    flows:['flow-ledger','etf-study','fed-reserve-study','treasury-debt-study','treasury-interest-study','census-trade-study'],
    curves:['yield-observatory','inversion-study','real-yield-study','cpi-study','labor-study','bill-study'],
    futures:['margin-study','cot-study','eia-crude-study','eia-supply-study'],
    'cross-border':['tic-observatory','tic-geography','tic-reconciliation','japan-mof-study','dollar-monthly-study']
  };
  for(const width of [320,390,820,1440]){
    for(const lang of ['en','zh']){
      const page=await browser.newPage({viewport:{width,height:844},reducedMotion:'reduce'});
      const errors=[];page.on('pageerror',e=>errors.push(e.message));
      for(const [room,ids] of Object.entries(chapterRooms)){
        await page.goto(new URL((lang==='zh'?'zh/':'')+room+'/',base).href);
        assert.equal(await page.locator('nav').count(),1);
        assert.deepEqual(await page.locator('#research-chapters a').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('href'))),ids.map(x=>'#'+x));
        assert.equal(await page.locator('.chapter-return a').count(),ids.length);
        assert.equal(await page.locator('#research-chapters').evaluate(e=>getComputedStyle(e).position),'static');
        // Verify a font-independent chevron and the readable translucent index veil.
        const indexArt=await page.locator('#research-chapters').evaluate(index=>{
          const marker=index.querySelector('.chapter-arrow'),markerStyle=getComputedStyle(marker),etch=getComputedStyle(marker,'::before');
          return {veil:getComputedStyle(index).backgroundImage,markerSize:markerStyle.fontSize,
            etchWidth:parseFloat(etch.borderRightWidth),etchHeight:parseFloat(etch.height),bounds:marker.getBoundingClientRect().width};
        });
        assert.match(indexArt.veil,/linear-gradient/);
        assert.equal(indexArt.markerSize,'0px');
        assert.ok(indexArt.etchWidth>=1&&indexArt.etchHeight>=5&&indexArt.bounds>10);

        await page.waitForFunction(()=>document.documentElement.style.getPropertyValue('--market-reading-edge')!=='');
        if(room==='flows'){
          await page.selectOption('#scenario','falling');
          assert.equal(await page.locator('#gap').innerText(),'0');
        }
        if(room==='futures'){
          await page.selectOption('#scenario','unfunded');
          assert.equal(await page.locator('#owed-cash').innerText(),'700.00');
        }
        if(room==='cross-border'){
          await page.click('#tic-sept');
          assert.equal(await page.locator('#tic-start').inputValue(),'2026-09');
        }
        for(const [i,id] of ids.entries()){
          const link=page.locator('#research-chapters a[href="#'+id+'"]');
          if(i===0){await link.focus();await link.press('Enter')}else await link.click();
          await page.waitForURL(new RegExp('#'+id+'$'));
          await page.waitForFunction(id=>{
            const target=document.getElementById(id),mast=document.querySelector('.market-nav');
            return target.getBoundingClientRect().top>=mast.getBoundingClientRect().bottom-2&&target.getBoundingClientRect().top<innerHeight;
          },id);
          assert.equal(await page.locator('#'+id).count(),1);
          assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
          if(i===ids.length-1){
            const hash=await page.evaluate(()=>location.hash);
            await page.click('#language');
            assert.equal(await page.evaluate(()=>location.hash),hash);
            assert.equal(await page.locator('html').getAttribute('lang'),lang==='zh'?'en':'zh-Hans');
            await page.click('#language');
            assert.equal(await page.evaluate(()=>location.hash),hash);
            assert.equal(await page.locator('html').getAttribute('lang'),lang==='zh'?'zh-Hans':'en');
          }
          const back=page.locator('[data-chapter-end="'+id+'"] a');
          await back.click();
          await page.waitForURL(/#research-chapters$/);
          await page.waitForFunction(()=>{
            const r=document.getElementById('research-chapters').getBoundingClientRect(),mast=document.querySelector('.market-nav');
            return r.top>=mast.getBoundingClientRect().bottom-2&&r.top<innerHeight;
          });
        }
        if(room==='flows'){
          assert.equal(await page.locator('#scenario').inputValue(),'falling');
          assert.equal(await page.locator('#change').innerText(),'-4');
        }
        if(room==='futures'){
          assert.equal(await page.locator('#scenario').inputValue(),'unfunded');
          assert.equal(await page.locator('#owed-cash').innerText(),'700.00');
        }
        if(room==='cross-border'){
          assert.equal(await page.locator('#tic-start').inputValue(),'2026-09');
        }
        if(width===390||width===1440)await page.locator('#research-chapters').screenshot({path:'test-results/chapter-index-'+room+'-'+lang+'-'+width+'.png',animations:'disabled'});
      }
      assert.deepEqual(errors,[]);await page.close();
    }
  }
  for(const width of [320,390,820,1440]){
    const page=await browser.newPage({locale:'zh-CN',viewport:{width,height:844}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    const response=await page.goto(new URL('zh/',base).href);
    assert.equal(response.status(),200);
    assert.equal(await page.locator('.snapshot-points circle').count(),10);
    assert.equal(await page.locator('.snapshot-metrics dd').last().innerText(),'+23 bp');
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    if([390,1440].includes(width))await page.screenshot({path:'test-results/home-zh-'+width+'.png',fullPage:true});
    await page.locator('.lab[href="flows/"]').click();
    await page.waitForURL(/\/flows\/$/);
    const value=async id=>page.locator('#'+id).innerText();
    const state=()=>page.locator('#status').getAttribute('data-state');
    assert.equal(await value('change'),'+5');
    assert.equal(await value('net'),'-3');
    assert.equal(await value('gap'),'0');
    assert.equal(await state(),'balanced');
    assert.equal(await page.locator('#bridge rect').count(),5);
    if([390,1440].includes(width))await page.screenshot({path:'test-results/flows-'+width+'.png',fullPage:true});
    await page.selectOption('#scenario','falling');
    assert.equal(await value('change'),'-4');assert.equal(await value('net'),'+5');
    await page.selectOption('#scenario','residual');
    assert.equal(await value('gap'),'+1');assert.equal(await state(),'unreconciled');
    assert.equal(await page.locator('#bridge rect').count(),6);
    await page.selectOption('#scenario','missing');
    assert.equal(await value('gap'),'—');assert.equal(await state(),'missing');
    assert.equal(await page.locator('#bridge rect').count(),0);
    await page.selectOption('#scenario','other');assert.equal(await value('gap'),'0');
    await page.fill('#flow','-2.25');assert.equal(await value('gap'),'-0.75');
    assert.equal(await page.locator('#scenario').inputValue(),'custom');
    await page.fill('#start','-1');assert.equal(await state(),'error');assert.equal(await value('gap'),'—');
    await page.selectOption('#scenario','rising');
    await page.click('#language');
    assert.equal(await page.locator('html').getAttribute('lang'),'en');
    assert.match(await value('status'),/investor money left/);
    assert.equal(await page.locator('h1').innerText(),'Assets rose. Did money flow in?');
    // Fixed Board ETF sector stock, NSA quarter and SAAR annual-rate data are independent.
    assert.equal(await page.locator('#etf-date-a option').count(),19);
    assert.equal(await value('etf-stock'),'16,149.621');
    assert.equal(await value('etf-nsa'),'+499.961');assert.equal(await value('etf-saar'),'+1,966.405');
    assert.equal(await page.locator('#etf-stock-chart path[data-series]').count(),1);
    assert.equal(await page.locator('#etf-nsa-chart rect[data-quarter]').count(),19);
    assert.equal(await page.locator('#etf-rows tr').count(),8);
    assert.equal(await page.locator('#etf-composition .etf-segment').count(),6);
    await page.selectOption('#etf-series','equities');assert.equal(await value('etf-stock'),'13,133.973');
    assert.equal(await value('etf-nsa'),'+311.405');assert.equal(await value('etf-saar'),'+1,212.181');
    await page.selectOption('#etf-group','objectives');assert.match(await value('etf-reconciliation'),/86,757/);
    await page.selectOption('#etf-series','commodity');await page.selectOption('#etf-date-a','2026:Q2');
    assert.equal(await value('etf-nsa'),'−6.745');assert.equal(await value('etf-saar'),'−26.980');
    await page.selectOption('#etf-date-b','2026:Q2');assert.match(await value('etf-nsa-delta'),/0.000$/);
    await page.locator('#language').click();assert.equal(await page.locator('#etf-series').inputValue(),'commodity');
    assert.equal(await page.locator('#etf-date-a').inputValue(),'2026:Q2');assert.equal(await value('etf-nsa'),'−6.745');
    await page.locator('#language').click();
    await page.selectOption('#etf-window','full');assert.equal(await page.locator('#etf-date-a option').count(),59);
    assert.equal(await page.locator('#etf-nsa-chart rect[data-quarter]').count(),59);
    await page.click('#etf-reset');assert.equal(await value('etf-stock'),'16,149.621');
    assert.equal(await value('gap'),'0');
    const etfCsv=await page.request.get(new URL('assets/fed-etf-quarterly.csv',base).href);
    assert.equal(etfCsv.status(),200);assert.equal((await etfCsv.text()).trim().split('\n').length,886);
    assert.equal(await value('reserve-level'),'2,954.369');
    assert.equal(await value('reserve-change'),'−51.784');
    assert.equal(await page.locator('#reserve-history polyline').count(),3);
    assert.equal(await page.locator('#reserve-a option').count(),261);
    await page.selectOption('#reserve-layer','components');assert.equal(await page.locator('#reserve-history polyline').count(),4);
    await page.click('#reserve-year');assert.equal(await value('reserve-change'),'+100.928');
    assert.equal(await page.locator('#reserve-bridge-bars [data-part="residual"] output').innerText(),'+0.001');
    await page.click('#reserve-full');assert.equal(await value('reserve-change'),'−1,074.091');
    await page.selectOption('#reserve-a','260');assert.equal(await value('reserve-change'),'0.000');
    await page.selectOption('#reserve-b','0');assert.equal(await value('reserve-change'),'+1,074.091');
    await page.click('#language');assert.equal(await page.locator('#reserve-b').inputValue(),'0');
    assert.equal(await page.locator('#reserve-layer').inputValue(),'components');
    assert.equal(await value('etf-stock'),'16,149.621');assert.equal(await value('gap'),'0');
    await page.click('#language');await page.click('#reserve-last-week');
    assert.equal(await page.locator('#debt-a option').count(),60);
    assert.equal(await value('debt-b-total'),'40,902,130,961,921.10');
    assert.equal(await value('debt-d-total'),'−3,912,965,605.98');
    assert.equal(await page.locator('#debt-chart path').count(),3);
    await page.click('#debt-all');assert.equal(await value('debt-d-total'),'+10,889,744,902,682.81');
    await page.selectOption('#debt-a','59');assert.equal(await value('debt-d-total'),'0.00');
    await page.click('#language');assert.equal(await page.locator('#debt-a').inputValue(),'59');
    assert.equal(await value('debt-d-total'),'0.00');await page.click('#language');
    await page.click('#debt-reset');assert.equal(await value('debt-d-total'),'−3,912,965,605.98');
    const debtCsv=await page.request.get(new URL('assets/treasury-debt-daily.csv',base).href);
    assert.equal(debtCsv.status(),200);assert.equal((await debtCsv.text()).trim().split('\n').length,1252);
    assert.equal(await page.locator('#interest-month option').count(),59);
    assert.equal(await value('interest-current-total'),'129,743,755,154.42');
    assert.equal(await value('interest-prior-total'),'96,254,652,133.43');
    assert.equal(await value('interest-delta-total'),'+33,489,103,020.99');
    assert.equal(await page.locator('#interest-chart path').count(),3);
    await page.selectOption('#interest-mode','fytd');
    assert.equal(await value('interest-current-total'),'245,204,998,430.90');
    assert.equal(await value('interest-prior-total'),'200,658,262,223.06');
    assert.equal(await page.locator('#interest-chart path').count(),18);
    await page.selectOption('#interest-month','56'); // September 2026: complete FY
    assert.equal(await value('interest-current-total'),'1,360,396,866,366.01');
    await page.click('#language');
    assert.equal(await page.locator('#interest-month').inputValue(),'56');
    assert.equal(await page.locator('#interest-mode').inputValue(),'fytd');
    assert.equal(await value('interest-current-total'),'1,360,396,866,366.01');
    await page.click('#language');
    await page.selectOption('#interest-month','57'); // October resets fiscal year
    assert.equal(await value('interest-current-total'),'115,461,243,276.48');
    await page.click('#interest-reset');
    assert.equal(await value('interest-current-total'),'129,743,755,154.42');
    for(const [file,count] of [['treasury-interest-leaf.csv',2699],['treasury-interest-monthly.csv',72]]){
      const res=await page.request.get(new URL('assets/'+file,base).href);assert.equal(res.status(),200);assert.equal((await res.text()).trim().split('\n').length,count);
    }
    assert.equal(await page.locator('#trade-month option').count(),60);
    assert.equal(await value('trade-current-total'),'−120,267');
    assert.equal(await value('trade-current-goods'),'−150,253');
    assert.equal(await value('trade-current-services'),'29,986');
    assert.equal(await value('trade-mom-total'),'−15,732');
    assert.equal(await value('trade-delta-total'),'−82,891');
    assert.equal(await value('trade-delta-rounding'),'+1');
    assert.equal(await value('trade-rolling-total'),'−921,689');
    assert.equal(await page.locator('#trade-chart path').count(),3);
    await page.selectOption('#trade-mode','exports');
    assert.equal(await value('trade-current-total'),'331,355');
    assert.equal(await value('trade-mom-total'),'+9,072');
    await page.click('#language');
    assert.equal(await page.locator('#trade-mode').inputValue(),'exports');
    assert.equal(await page.locator('#trade-month').inputValue(),'57');
    assert.equal(await value('trade-current-total'),'331,355');
    await page.selectOption('#trade-month','58');
    assert.equal(await value('trade-current-total'),'—');
    assert.equal(await value('trade-delta-total'),'—');
    assert.equal(await value('trade-rolling-total'),'—');
    assert.equal(await page.locator('#trade-chart circle').count(),0);
    await page.click('#language');
    assert.equal(await page.locator('#trade-month').inputValue(),'58');
    await page.selectOption('#trade-month','59');
    assert.equal(await value('trade-current-total'),'—');
    await page.click('#trade-reset');
    assert.equal(await value('trade-current-total'),'−120,267');
    assert.equal(await page.locator('#trade-chart circle').count(),3);
    for(const [file,count] of [['census-trade-monthly.csv',73],['census-trade-annual.csv',7]]){
      const res=await page.request.get(new URL('assets/'+file,base).href);assert.equal(res.status(),200);assert.equal((await res.text()).trim().split('\n').length,count);
    }
    const reserveCsv=await page.request.get(new URL('assets/fed-reserves-weekly.csv',base).href);
    assert.equal(reserveCsv.status(),200);assert.equal((await reserveCsv.text()).trim().split('\n').length,262);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);


    for(const route of ['flows/','methodology/','bonds/','curves/','futures/','equities/','cross-border/','portfolio/','options/','']){
      await page.goto(new URL(route,base).href);
      assert.equal(await page.locator('html').getAttribute('lang'),'en');
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`width ${width} ${route}`);
      assert.ok(await page.locator('h1').isVisible());
      if(width<=390) {
        const nav=await page.locator(route===''?'.mast':'nav').boundingBox();
        assert.ok(nav.height<135,'Mobile navigation should remain compact');
      }
      if([390,1440].includes(width))await page.screenshot({path:'test-results/'+(route.replace('/','')||'home')+'-en-'+width+'.png',fullPage:true});
      if([390,1440].includes(width))await verifyReadingEdge(page);
    }
    await page.locator('a.card[href="bonds/"]').click();
    await page.waitForURL(/\/bonds\/$/);
    assert.equal(await value('price'),'1,000.00');
    assert.equal(await value('shock-price'),'956.24');
    assert.equal(await value('modified'),'4.49');
    assert.equal(await value('exact'),'-4.38%');
    assert.equal(await page.locator('#bond-curve path').count(),3);
    assert.equal(await page.locator('.bond-formula math').count(),5);
    assert.equal(await page.locator('#bond-curve text').filter({hasText:/^0\.0%$/}).count(),1);
    await page.locator('.cashflow-details summary').click();
    assert.equal(await page.locator('#bond-cashflows tr').count(),10);
    await page.click('#long-bond');assert.equal(await value('shock-price'),'922.05');
    await page.click('#zero-bond');assert.equal(await value('macaulay'),'10.00');
    await page.fill('#yield','0');assert.equal(await value('price'),'1,000.00');
    await page.fill('#face','');assert.equal(await value('price'),'—');
    assert.equal(await page.locator('#bond-message').getAttribute('data-state'),'error');
    await page.click('#reset-bond');assert.equal(await value('exact'),'-4.38%');
    await page.locator('#shock').fill('-100');
    assert.match(await value('exact'),/^\+/);
    await page.click('#reset-bond');
    await page.click('#language');
    assert.equal(await page.locator('html').getAttribute('lang'),'zh-Hans');
    assert.match(page.url(),/\/zh\/bonds\/$/);
    assert.equal(await page.locator('h1').innerText(),'利率改变，债券值多少钱？');
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`bonds Chinese width ${width}`);
    if([390,1440].includes(width))await page.screenshot({path:'test-results/bonds-zh-'+width+'.png',fullPage:true});
    if(width<=390) assert.ok((await page.locator('nav').boundingBox()).height<135);
    assert.equal(await value('auction-high'),'4.864%');
    assert.equal(await value('auction-cover'),'2.47');
    assert.equal(await page.locator('#auction-a option').count(),59);
    await page.selectOption('#auction-term','5-Year');
    assert.equal(await value('auction-high'),'4.888%');
    assert.equal(await value('auction-cover'),'2.26');
    assert.equal(await page.locator('#auction-award').getAttribute('title'),'70000002500 USD par');
    assert.equal(await page.locator('#auction-chart [data-special=true]').count(),1);
    assert.equal(await page.locator('#auction-chart [data-auction-point=true]').count(),58);
    const unusualAuction=await page.locator('#auction-a option').filter({hasText:'2026-01-26'}).getAttribute('value');
    await page.selectOption('#auction-a',unusualAuction);
    assert.match(await page.locator('#auction-identities [data-period=A]').innerText(),/91282CGH8/);
    assert.match(await value('auction-warning'),/剩余2年/);
    assert.equal(await page.locator('#auction-ledger tr[data-amount=insidePublished] td').first().innerText(),'—');
    await page.selectOption('#auction-metric','shares');
    assert.equal(await page.locator('#auction-chart [data-special=true]').count(),3);
    await page.click('#language');assert.equal(await page.locator('#auction-a').inputValue(),unusualAuction);
    assert.equal(await page.locator('#auction-term').inputValue(),'5-Year');
    assert.equal(await page.locator('#auction-metric').inputValue(),'shares');
    assert.equal(await value('price'),'1,000.00');
    await page.click('#language');await page.selectOption('#auction-term','10-Year');
    assert.equal(await value('auction-high'),'4.977%');assert.equal(await value('auction-cover'),'2.64');
    assert.equal(await page.locator('#auction-a option').count(),60);
    assert.match(await page.locator('#auction-identities [data-period=B] a').getAttribute('href'),/R_20261208_2.pdf$/);
    const auctionCsv=await page.request.get(new URL('assets/treasury-note-auctions.csv',base).href);
    assert.equal(auctionCsv.status(),200);assert.equal((await auctionCsv.text()).trim().split('\n').length,179);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    await page.locator('a[href="../curves/"]').click();
    await page.waitForURL(/\/curves\/$/);
    assert.equal(await value('spread-a'),'+23 bp');
    assert.equal(await value('spread-b'),'−106 bp');
    assert.equal(await value('spread-change'),'+129 bp');
    assert.equal(await value('short-spread'),'+75 bp / −162 bp');
    assert.equal(await page.locator('#curve-rows tr').count(),10);
    assert.equal(await page.locator('#yield-plot path').count(),2);
    assert.equal(await page.locator('#yield-plot circle').count(),20);
    assert.equal(await page.locator('#curve-a option').count(),60);
    assert.equal(await page.locator('#curve-b option').count(),60);
    assert.equal(await value('inversion-negative'),'541 / 1248');
    assert.equal(await value('inversion-longest'),'537');
    assert.equal(await page.locator('#inversion-chart rect[data-inversion-run]').count(),4);
    await page.selectOption('#inversion-pair','10y3m');
    assert.equal(await value('inversion-negative'),'621 / 1248');
    assert.equal(await value('inversion-count'),'19');
    await page.selectOption('#inversion-pair','10y2y');
    await page.selectOption('#inversion-start','2023-05-01');await page.selectOption('#inversion-end','2023-05-05');
    assert.equal(await value('inversion-longest'),'5');
    assert.equal(await page.locator('#inversion-rows tr').getAttribute('data-left-censored'),'true');
    assert.equal(await page.locator('#inversion-rows tr').getAttribute('data-right-censored'),'true');

    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`curves width ${width}`);
    if([390,1440].includes(width))await page.screenshot({path:'test-results/curves-zh-'+width+'.png',fullPage:true});
    await page.selectOption('#curve-a','2022-01-31');assert.equal(await value('spread-a'),'+61 bp');
    assert.equal(await value('spread-change'),'+167 bp');
    await page.selectOption('#curve-b','2022-01-31');assert.equal(await value('spread-change'),'0 bp');
    assert.equal(await page.locator('#curve-rows td:last-child').filter({hasText:'0 bp'}).count(),10);
    await page.click('#language');assert.equal(await page.locator('html').getAttribute('lang'),'en');
    assert.equal(await page.locator('h1').innerText(),'The shape of interest rates');
    assert.equal(await page.locator('#inversion-start').inputValue(),'2023-05-01');
    assert.equal(await value('inversion-longest'),'5');
    await page.selectOption('#inversion-start','2026-12-31');
    assert.equal(await value('inversion-count'),'—');
    await page.selectOption('#inversion-end','2026-12-31');
    assert.equal(await value('inversion-count'),'0');
    await page.click('#inversion-full');assert.equal(await value('inversion-longest'),'537');
    // Same-day par nominal vs real Treasury curves; separate from the inversion study.
    assert.equal(await page.locator('#real-date-a option').count(),1248);
    assert.equal(await value('real-nominal'),'5.21%');assert.equal(await value('real-real'),'3.01%');
    assert.match(await value('real-proxy'),/^2.20/);
    assert.equal(await page.locator('#real-chart path[data-series]').count(),3);
    await page.selectOption('#real-date-a','2022-01-03');
    assert.equal(await value('real-real'),'-0.97%');
    assert.match(await value('real-proxy'),/^2.60/);
    await page.selectOption('#real-tenor','5');
    assert.equal(await value('real-real'),'-1.58%');
    assert.match(await value('real-proxy'),/^2.95/);
    assert.equal(await page.locator('#real-rows tr').count(),5);
    assert.equal(await page.locator('#real-rows tr[data-selected=true]').count(),1);
    await page.locator('#language').click();
    assert.equal(await page.locator('#real-date-a').inputValue(),'2022-01-03');
    assert.equal(await page.locator('#real-tenor').inputValue(),'5');
    assert.equal(await value('real-real'),'-1.58%');
    await page.locator('#language').click();
    await page.click('#real-reset');assert.equal(await value('real-real'),'3.01%');
    // Retrospective CPI/CMT comparison: exact gaps, no synthetic month, native locale retention.
    assert.equal(await page.locator('#cpi-month option').count(),60);
    assert.equal(await value('cpi-h'),'3.68%');assert.equal(await value('cpi-c'),'2.89%');
    assert.match(await value('cpi-p'),/^2.15/);
    assert.equal(await page.locator('#cpi-chart path[data-series]').count(),3);
    assert.equal((await page.locator('#cpi-chart path[data-series=headline]').getAttribute('d')).match(/M/g).length,3);
    await page.selectOption('#cpi-tenor','5');assert.match(await value('cpi-p'),/^2.17/);
    await page.selectOption('#cpi-month','2025-10');
    assert.equal(await value('cpi-h'),'—');assert.equal(await value('cpi-h-index'),'—');
    assert.equal(await page.locator('#cpi-chart circle[data-marker]').count(),1);
    await page.selectOption('#cpi-month','2026-10');assert.equal(await value('cpi-h'),'—');
    assert.equal(await value('cpi-h-index'),'337.511');assert.equal(await value('cpi-h-prior'),'—');
    await page.selectOption('#cpi-month','2026-12');assert.equal(await value('cpi-c'),'—');
    assert.equal(await value('cpi-treasury-date'),'2026-12-31');assert.match(await value('cpi-p'),/^2.22/);
    await page.locator('#language').click();
    assert.equal(await page.locator('#cpi-month').inputValue(),'2026-12');
    assert.equal(await page.locator('#cpi-tenor').inputValue(),'5');
    assert.match(await value('cpi-status'),/尚未公布/);
    await page.locator('#language').click();await page.click('#cpi-reset');
    assert.equal(await value('cpi-h'),'3.68%');assert.match(await value('cpi-p'),/^2.15/);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
    assert.equal(await page.locator('#labor-month option').count(),60);
    assert.deepEqual(await Promise.all(['unemployment','participation','employment'].map(k=>value('labor-'+k))),['4.0%','61.8%','59.3%']);
    assert.equal(await value('labor-yoy-unemployment'),'−0.5 pp');assert.equal(await value('labor-implied'),'59.3280%');assert.equal(await value('labor-residual'),'−0.0280 pp');
    assert.equal(await page.locator('#labor-population-chart path[data-series]').count(),2);
    assert.equal((await page.locator('#labor-unemployment-chart path[data-series]').getAttribute('d')).match(/M/g).length,2);
    await page.selectOption('#labor-month','2025-10');assert.equal(await value('labor-unemployment'),'—');
    assert.equal(await page.locator('#labor-population-chart circle[data-marker]').count(),0);
    await page.selectOption('#labor-month','2026-10');assert.equal(await value('labor-unemployment'),'4.1%');assert.equal(await value('labor-yoy-unemployment'),'—');
    await page.selectOption('#labor-month','2026-12');assert.equal(await value('labor-participation'),'—');assert.equal(await value('labor-residual'),'—');
    await page.click('#language');assert.equal(await page.locator('#labor-month').inputValue(),'2026-12');assert.match(await value('labor-status'),/尚未公布/);
    await page.click('#language');await page.click('#labor-reset');assert.equal(await value('labor-employment'),'59.3%');
    const laborCsv=await page.request.get(new URL('assets/bls-labor-monthly.csv',base).href);
    assert.equal(laborCsv.status(),200);assert.equal((await laborCsv.text()).trim().split('\n').length,61);
    const cpiCsv=await page.request.get(new URL('assets/bls-cpi-comparison.csv',base).href);
    assert.equal(cpiCsv.status(),200);assert.equal((await cpiCsv.text()).trim().split('\n').length,61);
    // Distinct official Treasury bill quotations, not CMTs or TIPS.
    assert.equal(await page.locator('#bill-date-a option').count(),1248);
    assert.equal(await value('bill-discount'),'4.32%');assert.equal(await value('bill-coupon'),'4.43%');
    assert.equal(await value('bill-gap'),'+11 bp');assert.equal(await page.locator('#bill-rows tr').count(),7);
    assert.equal(await page.locator('#bill-chart path[data-series]').count(),2);
    assert.equal(await page.locator('#bill-gap-chart path[data-series]').count(),1);
    await page.selectOption('#bill-tenor','52');assert.equal(await value('bill-gap'),'+23 bp');
    await page.selectOption('#bill-tenor','6');assert.match(await value('bill-coverage'),/468/);
    assert.equal(await value('bill-gap-delta'),'Versus B: —');
    await page.selectOption('#bill-date-a','2025-02-14');assert.equal(await value('bill-gap'),'—');
    assert.equal(await page.locator('#bill-chart circle[data-marker=A]').count(),0);
    await page.selectOption('#bill-date-a','2025-02-18');assert.equal(await value('bill-gap'),'+8 bp');
    await page.selectOption('#bill-date-b','2025-02-18');assert.equal(await value('bill-gap-delta'),'Versus B: 0 bp');
    await page.locator('#language').click();assert.equal(await page.locator('#bill-tenor').inputValue(),'6');
    assert.equal(await page.locator('#bill-date-a').inputValue(),'2025-02-18');assert.equal(await value('bill-gap'),'+8 bp');
    assert.match(await value('bill-gap-delta'),/0 bp/);
    await page.locator('#language').click();
    const billCsv=await page.request.get(new URL('assets/treasury-bill-quotes.csv',base).href);
    assert.equal(billCsv.status(),200);assert.equal((await billCsv.text()).trim().split('\n').length,8737);
    await page.click('#bill-reset');assert.equal(await value('bill-gap'),'+11 bp');



    assert.equal(await page.locator('#curve-a').inputValue(),'2022-01-31');
    await page.click('#curve-reset');assert.equal(await value('spread-change'),'+129 bp');
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`curves English width ${width}`);
    if([390,1440].includes(width))await page.screenshot({path:'test-results/curves-en-'+width+'.png',fullPage:true});
    const csv=await page.request.get(new URL('assets/treasury-monthly.csv',base).href);
    assert.equal(csv.status(),200);
    assert.equal((await csv.text()).trim().split('\n').length,61);
    await page.selectOption('#curve-frequency','daily');
    assert.equal(await page.locator('#curve-a option').count(),1248);
    await page.selectOption('#curve-a','2026-12-30');
    assert.equal(await value('spread-a'),'+23 bp');
    assert.equal(await page.locator('#curve-a').inputValue(),'2026-12-30');
    await page.selectOption('#curve-frequency','monthly');
    assert.equal(await page.locator('#curve-a').inputValue(),'2026-12-31');
    const dailyCsv=await page.request.get(new URL('assets/treasury-daily.csv',base).href);
    assert.equal(dailyCsv.status(),200);assert.equal((await dailyCsv.text()).trim().split('\n').length,1249);
    await page.locator('.breadcrumbs a').click();
    await page.locator('a.card[href="curves/"]').click();await page.waitForURL(/\/curves\/$/);
    assert.equal(await value('spread-a'),'+23 bp');
    await page.locator('.breadcrumbs a').click();
    await page.locator('a.card[href="futures/"]').click();await page.waitForURL(/\/futures\/$/);
    assert.equal(await value('total-pnl'),'0.00');
    assert.equal(await value('added-cash'),'700.00');
    assert.equal(await value('final-equity'),'2,700.00');
    assert.equal(await value('total-contributed'),'2,700.00');
    assert.equal(await value('maintenance-total'),'1,500.00');
    assert.equal(await page.locator('#margin-rows tr').count(),3);
    assert.equal(await page.locator('#margin-chart path').count(),2);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`futures English width ${width}`);
    if([390,1440].includes(width))await page.screenshot({path:'test-results/futures-en-'+width+'.png',fullPage:true});
    await page.selectOption('#scenario','quiet');
    assert.equal(await value('added-cash'),'0.00');
    assert.equal(await value('final-equity'),'2,000.00');
    await page.selectOption('#scenario','whipsaw');assert.equal(await value('added-cash'),'1,000.00');
    await page.selectOption('#scenario','unfunded');assert.equal(await value('owed-cash'),'700.00');
    assert.equal(await value('total-pnl'),'-700.00');
    assert.equal(await page.locator('#margin-rows tr').count(),2);
    assert.match(await value('futures-status'),/stopped/);
    await page.click('#language');assert.equal(await page.locator('html').getAttribute('lang'),'zh-Hans');
    assert.equal(await page.locator('#scenario').inputValue(),'unfunded');
    assert.match(await value('futures-status'),/停止/);
    await page.click('#futures-reset');assert.equal(await value('added-cash'),'700.00');
    await page.selectOption('#side','short');assert.equal(await page.locator('#scenario').inputValue(),'custom');
    assert.equal(await value('added-cash'),'0.00');
    await page.fill('#prices','100, 95');await page.selectOption('#side','long');
    assert.equal(await value('added-cash'),'0.00');assert.equal(await value('final-equity'),'1,500.00');
    await page.fill('#prices','100, ???');assert.equal(await value('total-pnl'),'—');
    assert.equal(await page.locator('#margin-rows tr').count(),0);assert.equal(await page.locator('#margin-chart path').count(),0);
    await page.click('#futures-reset');assert.equal(await value('total-pnl'),'0.00');
    // Official CFTC history is independent of the fictional margin simulation.
    assert.equal(await page.locator('#cot-date-a option').count(),262);
    assert.equal(await value('cot-oi'),'370,175');
    assert.equal(await value('cot-net'),'+104,473');assert.equal(await value('cot-share'),'+28.22%');
    assert.equal(await page.locator('#cot-rows tr').count(),5);
    assert.equal(await page.locator('#cot-rows tr[data-selected=true]').count(),1);
    assert.equal(await page.locator('#cot-net-chart path[data-series]').count(),1);
    assert.equal(await page.locator('#cot-share-chart path[data-series]').count(),1);
    await page.selectOption('#cot-market','067651');assert.equal(await value('cot-net'),'−853');
    await page.selectOption('#cot-market','002602');assert.equal(await value('cot-net'),'−249,304');
    await page.selectOption('#cot-market','088691');await page.selectOption('#cot-category','producer');
    assert.equal(await value('cot-net'),'+905');
    assert.equal(await page.locator('#cot-rows tr[data-selected=true] td').nth(2).innerText(),'—');
    await page.selectOption('#cot-date-b','2026-12-28');assert.match(await value('cot-net-change'),/0$/);
    await page.locator('#language').click();assert.equal(await page.locator('#cot-category').inputValue(),'producer');
    assert.equal(await page.locator('#cot-date-b').inputValue(),'2026-12-28');assert.equal(await value('cot-net'),'+905');
    await page.locator('#language').click();await page.click('#cot-reset');
    assert.equal(await value('cot-net'),'+104,473');assert.equal(await value('added-cash'),'700.00');
    const cotCsv=await page.request.get(new URL('assets/cftc-cot-positions.csv',base).href);
    assert.equal(cotCsv.status(),200);assert.equal((await cotCsv.text()).trim().split('\n').length,3931);
    assert.deepEqual(await page.locator('#crude-metrics output').allTextContents(),['684.010','428.269','255.741']);
    assert.equal(await page.locator('#crude-a option').count(),260);
    assert.deepEqual(await page.locator('#crude-reference-values output').allTextContents(),['−152.097','+5.381','−157.478']);
    assert.match(await value('crude-reference-date'),/2025-12-26/);
    assert.equal(await page.locator('#crude-history polyline').count(),3);
    await page.selectOption('#crude-view','change');
    assert.equal(await page.locator('#crude-history polyline[data-series=total]').evaluate(e=>e.getAttribute('points').split(' ').length),259);
    await page.click('#crude-52');assert.match(await page.locator('#crude-metrics [data-stock=total] .crude-delta').innerText(),/−152.097/);
    await page.click('#crude-full');assert.match(await page.locator('#crude-metrics [data-stock=total] .crude-delta').innerText(),/−322.670/);
    await page.selectOption('#crude-a','259');assert.match(await page.locator('#crude-metrics [data-stock=total] .crude-delta').innerText(),/0.000/);
    await page.selectOption('#crude-b','0');assert.match(await page.locator('#crude-metrics [data-stock=total] .crude-delta').innerText(),/\+322.670/);
    assert.deepEqual(await page.locator('#crude-reference-values output').allTextContents(),['—','—','—']);
    await page.click('#language');assert.equal(await page.locator('#crude-b').inputValue(),'0');
    assert.equal(await page.locator('#crude-view').inputValue(),'change');
    assert.equal(await value('cot-net'),'+104,473');assert.equal(await value('added-cash'),'700.00');
    await page.click('#language');await page.click('#crude-latest');
    const crudeCsv=await page.request.get(new URL('assets/eia-crude-weekly.csv',base).href);
    assert.equal(crudeCsv.status(),200);assert.equal((await crudeCsv.text()).trim().split('\n').length,261);
    // Distinct physical supply and refining study; source exact, no false balance.
    assert.equal(await page.locator('#supply-week option').count(),260);
    assert.equal(await value('supply-production'),'14,156');assert.equal(await value('supply-netImports'),'2,157');
    assert.equal(await value('supply-refinerInput'),'17,258');assert.equal(await value('supply-utilization'),'97.3%');
    assert.equal(await value('supply-avg-production'),'14,191.75');assert.equal(await value('supply-avg-utilization'),'97.525%');
    assert.equal(await value('supply-partial'),'−945');assert.equal(await value('supply-stock'),'+1,254');
    assert.equal(await page.locator('#supply-volume-chart path[data-series]').count(),3);
    assert.equal(await page.locator('#supply-util-chart path[data-series]').count(),1);
    await page.selectOption('#supply-mode','avg4');await page.selectOption('#supply-week','0');
    assert.equal(await value('supply-avg-production'),'—');assert.equal(await value('supply-avg-utilization'),'—');
    assert.equal(await value('supply-stock'),'—');assert.equal(await page.locator('#supply-volume-chart circle[data-marker]').count(),0);
    await page.locator('#language').click();
    assert.equal(await page.locator('#supply-week').inputValue(),'0');assert.equal(await page.locator('#supply-mode').inputValue(),'avg4');
    assert.equal(await value('supply-stock'),'—');
    await page.locator('#language').click();await page.click('#supply-reset');
    assert.equal(await value('supply-partial'),'−945');assert.equal(await value('supply-stock'),'+1,254');
    assert.equal(await page.locator('#supply-volume-chart circle[data-marker]').count(),3);
    assert.equal(await page.locator('#supply-util-chart circle[data-marker]').count(),1);
    const supplyCsv=await page.request.get(new URL('assets/eia-supply-weekly.csv',base).href);
    assert.equal(supplyCsv.status(),200);assert.equal((await supplyCsv.text()).trim().split('\n').length,261);

    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);


    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`futures Chinese width ${width}`);
    if([390,1440].includes(width))await page.screenshot({path:'test-results/futures-zh-'+width+'.png',fullPage:true});
    await page.locator('.breadcrumbs a').click();
    await page.locator('a.card[href="equities/"]').click();await page.waitForURL(/\/equities\/$/);
    assert.equal(await value('price-return'),'+4.00%');
    assert.equal(await value('cash-return'),'+7.00%');
    assert.equal(await value('reinvest-return'),'+7.14%');
    assert.equal(await page.locator('#equity-chart path').count(),3);
    assert.equal(await page.locator('#equity-rows tr').count(),4);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`equities Chinese width ${width}`);
    if([390,1440].includes(width))await page.screenshot({path:'test-results/equities-zh-'+width+'.png',fullPage:true});
    await page.selectOption('#scenario','falling');assert.equal(await value('cash-return'),'-45.00%');assert.equal(await value('reinvest-return'),'-50.00%');
    await page.selectOption('#scenario','reverse');assert.equal(await value('reinvest-return'),'+10.00%');
    await page.selectOption('#scenario','same-day');assert.equal(await value('cash-return'),'-0.25%');
    await page.click('#language');assert.equal(await page.locator('html').getAttribute('lang'),'en');
    assert.equal(await page.locator('#scenario').inputValue(),'same-day');assert.equal(await value('cash-return'),'-0.25%');
    await page.click('#add-session');assert.equal(await page.locator('#scenario').inputValue(),'custom');assert.equal(await page.locator('#equity-rows tr').count(),3);
    await page.click('#remove-session');assert.equal(await page.locator('#equity-rows tr').count(),2);
    await page.locator('#equity-inputs tr:last-child input[data-field="price"]').fill('');
    assert.equal(await value('price-return'),'—');assert.equal(await page.locator('#equity-chart path').count(),0);
    await page.click('#equity-reset');assert.equal(await value('reinvest-return'),'+7.14%');
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`equities English width ${width}`);
    if([390,1440].includes(width))await page.screenshot({path:'test-results/equities-en-'+width+'.png',fullPage:true});
    assert.deepEqual(await page.locator('#issuance-focus output').allTextContents(),['-164.48','267.09','431.57','216.40','215.17']);
    assert.equal(await page.locator('#issuance-rows tr').count(),59);
    await page.selectOption('#issuance-a','2026Q3');
    assert.ok((await page.locator('#issuance-focus .delta').allTextContents()).every(v=>v.includes('0.00')));
    await page.selectOption('#issuance-range','all');assert.equal(await page.locator('#issuance-rows tr').count(),120);
    await page.selectOption('#issuance-frequency','monthly');assert.equal(await page.locator('#issuance-rows tr').count(),393);
    await page.selectOption('#issuance-b','2026-06-30');assert.deepEqual(await page.locator('#issuance-focus output').allTextContents(),['92.20','69.61']);
    await page.click('#language');assert.equal(await page.locator('#issuance-b').inputValue(),'2026-06-30');
    assert.equal(await page.locator('#issuance-frequency').inputValue(),'monthly');assert.equal(await value('reinvest-return'),'+7.14%');
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    await page.click('#language');await page.selectOption('#issuance-range','five');assert.equal(await page.locator('#issuance-rows tr').count(),57);
    const issuanceCsv=await page.request.get(new URL('assets/fed-issuance-monthly.csv',base).href);
    assert.equal(issuanceCsv.status(),200);assert.equal((await issuanceCsv.text()).trim().split('\n').length,394);

    await page.locator('.breadcrumbs a').click();
    await page.locator('a.card[href="cross-border/"]').click();await page.waitForURL(/\/cross-border\/$/);
    assert.equal(await value('tic-change'),'-153.965');
    assert.equal(await value('tic-net'),'+191.727');
    assert.equal(await value('tic-valuation'),'-504.345');
    assert.equal(await value('tic-residual'),'+158.653');
    assert.equal(await page.locator('#tic-bars rect').count(),4);
    assert.equal(await page.locator('#tic-history path').count(),3);
    assert.equal(await page.locator('#tic-history circle').count(),36);
    assert.equal(await page.locator('#tic-history text').filter({hasText:/^2026-09$/}).getAttribute('text-anchor'),'end');
    assert.match(await value('tic-history-period'),/12 months of context/);
    assert.equal(await page.locator('#tic-rows tr').count(),1);
    assert.equal(await page.locator('#tic-start option').count(),45);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`TIC English width ${width}`);
    if([390,1440].includes(width))await page.screenshot({path:'test-results/tic-en-'+width+'.png',fullPage:true});
    await page.click('#tic-jan');assert.equal(await value('tic-change'),'+171.134');assert.equal(await value('tic-net'),'-38.812');
    await page.click('#tic-all');assert.equal(await value('tic-change'),'+15,299.517');assert.equal(await page.locator('#tic-rows tr').count(),45);
    assert.equal(await page.locator('#tic-class-rows tr').count(),5);
    assert.equal(await page.locator('#tic-class-rows [data-asset="eqty"] [data-metric="valuation"]').innerText(),'+9,695.299');
    assert.equal(await page.locator('#tic-class-rows [data-asset="total"] [data-metric="net"]').innerText(),'+4,985.418');
    assert.equal(await page.locator('#tic-start option[value="2023-01"]').count(),0);
    await page.locator('#tic-class-rows button[data-asset="treas"]').click();assert.equal(await value('tic-net'),'+1,807.721');
    assert.equal(await page.locator('#tic-class-rows button[data-asset="treas"]').getAttribute('aria-pressed'),'true');
    assert.equal(await page.locator('#tic-geo-rows tr').count(),5);
    assert.equal(await page.locator('#tic-geo-rows tr[data-location="41408"] [data-metric="change"]').innerText(),'-320.132');
    await page.locator('#tic-geo-rows button[data-location="41408"]').click();
    assert.equal(await page.locator('#tic-geo-months tr').count(),45);
    assert.equal(await page.locator('#tic-geo-rows button[data-location="41408"]').getAttribute('aria-pressed'),'true');

    await page.click('#language');assert.equal(await page.locator('html').getAttribute('lang'),'zh-Hans');
    assert.equal(await page.locator('#tic-asset').inputValue(),'treas');assert.equal(await value('tic-net'),'+1,807.721');
    assert.equal(await page.locator('#tic-geo-rows button[data-location="41408"]').innerText(),'中国内地');
    assert.equal(await page.locator('#tic-geo-months tr').count(),45);

    await page.selectOption('#tic-start','2026-10');await page.selectOption('#tic-end','2026-09');
    assert.equal(await value('tic-change'),'—');assert.equal(await page.locator('#tic-rows tr').count(),0);assert.equal(await page.locator('#tic-class-rows tr').count(),0);
    assert.equal(await page.locator('#tic-geo-rows tr').count(),0);
    assert.equal(await page.locator('#tic-geo-months tr').count(),0);

    await page.click('#tic-sept');assert.equal(await value('tic-change'),'-153.965');
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`TIC Chinese width ${width}`);
    if([390,1440].includes(width))await page.screenshot({path:'test-results/tic-zh-'+width+'.png',fullPage:true});
    const ticCsv=await page.request.get(new URL('assets/tic-monthly.csv',base).href);
    assert.equal(ticCsv.status(),200);assert.equal((await ticCsv.text()).trim().split('\n').length,47);
    assert.equal(await page.locator('#mof-a option').count(),259);
    assert.equal(await page.locator('#mof-result-a').innerText(),'-1,229.7');
    assert.equal(await page.locator('#mof-result-b').innerText(),'+1,082.7');
    assert.equal(await page.locator('#mof-difference').innerText(),'—');
    assert.equal(await page.locator('#mof-chart [data-direction]').count(),2);
    await page.selectOption('#mof-window','4');
    assert.equal(await page.locator('#mof-result-a').innerText(),'+505.5');
    assert.equal(await page.locator('#mof-result-b').innerText(),'+71.3');
    await page.selectOption('#mof-direction-b','outward');
    assert.equal(await page.locator('#mof-difference').innerText(),'0.0');
    await page.selectOption('#mof-a','0');
    assert.equal(await page.locator('#mof-result-a').innerText(),'—');
    assert.equal(await page.locator('#mof-difference').innerText(),'—');
    await page.click('#language');
    assert.equal(await page.locator('#mof-window').inputValue(),'4');
    assert.equal(await page.locator('#mof-a').inputValue(),'0');
    assert.equal(await page.locator('#mof-direction-b').inputValue(),'outward');
    assert.equal(await page.locator('#mof-ledger tbody tr').count(),6);
    assert.equal(await page.locator('header.market-nav').count(),1);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    const mofCsv=await page.request.get(new URL('assets/japan-mof-weekly.csv',base).href);
    assert.equal(mofCsv.status(),200);assert.equal((await mofCsv.text()).trim().split('\n').length,260);
    await page.click('#language');
    const geoCsv=await page.request.get(new URL('assets/tic-geography.csv',base).href);
    assert.equal(geoCsv.status(),200);assert.equal((await geoCsv.text()).trim().split('\n').length,231);

    await page.goto(new URL('zh/',base).href);
    await page.locator('a.card[href="portfolio/"]').click();await page.waitForURL(/\/portfolio\/$/);
    assert.equal(await value('risk-sigma'),'10.58%');
    assert.equal(await value('risk-benchmark'),'16.00%');
    assert.equal(await value('risk-stress'),'−16.00%');
    assert.equal(await value('risk-var'),'112.00 %²');
    assert.equal(await page.locator('#risk-chart path').count(),2);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`Portfolio Chinese width ${width}`);
    assert.equal(await page.locator(".risk-formula").evaluate(el=>el.scrollWidth<=el.clientWidth+1&&[...el.children].every(x=>x.getBoundingClientRect().right<=el.getBoundingClientRect().right)),true,`Entire equation visible: Chinese ${width}`);
    if([390,1440].includes(width))await page.screenshot({path:'test-results/portfolio-zh-'+width+'.png',fullPage:true});
    await page.click('[data-risk="offset"]');
    assert.equal(await value('risk-sigma'),'0.00%');assert.equal(await value('risk-stress'),'−30.00%');
    await page.click('#language');assert.equal(await page.locator('html').getAttribute('lang'),'en');
    assert.equal(await page.locator('#risk-rho').inputValue(),'-100');assert.equal(await value('risk-sigma'),'0.00%');
    await page.click('[data-risk="together"]');assert.equal(await value('risk-sigma'),'16.00%');
    await page.fill('#risk-rho','0');assert.equal(await value('risk-sigma'),'12.65%');
    await page.fill('#risk-rho','');assert.equal(await value('risk-sigma'),'—');assert.equal(await page.locator('#risk-chart path').count(),0);
    await page.click('[data-risk="concentrated"]');assert.equal(await value('risk-sigma'),'20.00%');
    await page.click('[data-risk="balanced"]');assert.equal(await value('risk-sigma'),'10.58%');
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`Portfolio English width ${width}`);
    assert.equal(await page.locator(".risk-formula").evaluate(el=>el.scrollWidth<=el.clientWidth+1&&[...el.children].every(x=>x.getBoundingClientRect().right<=el.getBoundingClientRect().right)),true,`Entire equation visible: English ${width}`);
    if([390,1440].includes(width))await page.screenshot({path:'test-results/portfolio-en-'+width+'.png',fullPage:true});
    assert.equal(await value('dollar-r'),'0.064');
    assert.equal(await value('dollar-full-r'),'0.279');
    assert.equal(await page.locator('#dollar-end option').count(),1242);
    assert.equal(await page.locator('#dollar-scatter circle').count(),60);
    assert.equal(await page.locator('#dollar-pairs tr').count(),60);
    await page.selectOption('#dollar-tenor','10');assert.equal(await value('dollar-r'),'0.132');
    await page.selectOption('#dollar-window','120');assert.equal(await value('dollar-r'),'0.210');
    assert.equal(await page.locator('#dollar-scatter circle').count(),120);
    await page.selectOption('#dollar-end','0');assert.equal(await value('dollar-r'),'—');
    assert.equal(await page.locator('#dollar-pairs tr').count(),1);
    await page.click('#language');assert.equal(await page.locator('#dollar-end').inputValue(),'0');
    assert.equal(await page.locator('#dollar-tenor').inputValue(),'10');
    assert.equal(await value('risk-sigma'),'10.58%');
    await page.click('#language');await page.selectOption('#dollar-end','1241');
    await page.selectOption('#dollar-window','20');assert.equal(await value('dollar-r'),'-0.066');
    const dollarCsv=await page.request.get(new URL('assets/dollar-rates-paired.csv',base).href);
    assert.equal(dollarCsv.status(),200);assert.equal((await dollarCsv.text()).trim().split('\n').length,1243);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);

    await page.goto(new URL('options/',base).href);
    assert.equal(await value('opt-call-net'),'−$600.00');assert.equal(await value('opt-put-net'),'−$400.00');
    assert.equal(await value('opt-call-be'),'$106.00');assert.equal(await value('opt-put-be'),'$96.00');
    assert.equal(await page.locator('#opt-chart path').count(),2);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    if([390,1440].includes(width))await page.screenshot({path:'test-results/options-en-'+width+'.png',fullPage:true});
    await page.click('[data-option-scenario="inMoney"]');
    assert.equal(await value('opt-call-intrinsic'),'$4.00');assert.equal(await value('opt-call-net'),'−$200.00');
    await page.click('#language');assert.equal(await page.locator('html').getAttribute('lang'),'zh-Hans');assert.ok(page.url().endsWith('/zh/options/'));assert.equal(await page.locator('#opt-spot').inputValue(),'104.00');assert.equal(await value('opt-call-net'),'−$200.00');
    await page.click('[data-option-scenario="rise"]');assert.equal(await value('opt-call-net'),'+$1,400.00');
    await page.click('[data-option-scenario="fall"]');assert.equal(await value('opt-put-net'),'+$600.00');
    await page.fill('#opt-put','101');assert.equal(await value('opt-put-be'),'无非负价格');
    await page.fill('#opt-spot','');assert.equal(await value('opt-call-net'),'—');assert.equal(await page.locator('#opt-chart path').count(),0);
    await page.click('[data-option-scenario="at"]');assert.equal(await value('opt-call-net'),'−$600.00');
    await page.fill('#opt-spot','0');assert.equal(await value('opt-put-net'),'+$9,600.00');
    await page.fill('#opt-mult','1.5');assert.equal(await value('opt-call-net'),'—');
    await page.click('[data-option-scenario="at"]');
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    if([390,1440].includes(width))await page.screenshot({path:'test-results/options-zh-'+width+'.png',fullPage:true});
    assert.deepEqual(errors,[]);
    await page.close();
  }
  await verifyDollarMonthly(browser,base);
  await verifyDollarFolio(browser,base);
  await verifyEquityRegister(browser,base);
  await verifyEtfWaterline(browser,base);
  await verifyRealYieldAnatomy(browser,base);
  await verifyAuctionRegister(browser,base);
  await verifyCotBalance(browser,base);
  await verifySupplyRoutes(browser,base);
  await verifyDebtRegister(browser,base);
  await verifyCpiHorizons(browser,base);
  await verifyReserveHinge(browser,base);
  await verifyTradeLens(browser,base);
} finally {await browser.close()}
console.log('Browser: 4 viewport sizes, 5 flow scenarios and fixed-income lab, custom/invalid inputs, historical Treasury curves, futures margin, language persistence, 10 pages, including the portfolio risk lab and option expiration, passed.');
