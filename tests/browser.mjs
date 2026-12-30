import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import {mkdir,stat} from 'node:fs/promises';
import path from 'node:path';
const base = process.env.SITE_URL || 'http://127.0.0.1:8000/';
const browser = await chromium.launch({headless:true});
try {
  await mkdir('test-results',{recursive:true});
  for(const [locale,expected] of [['zh-CN','zh-Hans'],['en-US','en'],['ja-JP','en']]){
    const page=await browser.newPage({locale});
    for(const route of ['', 'flows/', 'bonds/', 'curves/', 'futures/', 'methodology/']){
      await page.goto(new URL(route,base).href);
      assert.equal(await page.locator('html').getAttribute('lang'),expected);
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
  assert.equal(await publicPage.locator('html').getAttribute('lang'),'zh-Hans');
  await publicPage.locator('#language').click();
  assert.equal(await publicPage.locator('html').getAttribute('lang'),'en');
  assert.equal((await context.cookies()).find(c=>c.name==='ly_language').value,'en');
  await publicPage.goto('https://finance.light-year.space/curves/');
  assert.equal(await publicPage.locator('html').getAttribute('lang'),'en');
  await context.close();

  for(const width of [320,390,820,1440]){
    const page=await browser.newPage({locale:'zh-CN',viewport:{width,height:844}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    const response=await page.goto(base);
    assert.equal(response.status(),200);
    await page.locator('.cta').click();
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
    for(const route of ['flows/','methodology/','bonds/','curves/','futures/','']){
      await page.goto(new URL(route,base).href);
      assert.equal(await page.locator('html').getAttribute('lang'),'en');
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`width ${width} ${route}`);
      assert.ok(await page.locator('h1').isVisible());
      if(width<=390) {
        const nav=await page.locator('nav').boundingBox();
        assert.ok(nav.height<135,'Mobile navigation should fit in two compact rows');
      }
      if([390,1440].includes(width))await page.screenshot({path:'test-results/'+(route.replace('/','')||'home')+'-en-'+width+'.png',fullPage:true});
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
    assert.equal(await page.locator('h1').innerText(),'利率改变，债券值多少钱？');
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`bonds Chinese width ${width}`);
    if([390,1440].includes(width))await page.screenshot({path:'test-results/bonds-zh-'+width+'.png',fullPage:true});
    if(width<=390) assert.ok((await page.locator('nav').boundingBox()).height<135);
    await page.locator('a[href="../curves/"]').click();
    await page.waitForURL(/\/curves\/$/);
    assert.equal(await value('spread-a'),'+33 bp');
    assert.equal(await value('spread-b'),'−106 bp');
    assert.equal(await value('spread-change'),'+139 bp');
    assert.equal(await value('short-spread'),'+21 bp / −162 bp');
    assert.equal(await page.locator('#curve-rows tr').count(),10);
    assert.equal(await page.locator('#yield-plot path').count(),2);
    assert.equal(await page.locator('#yield-plot circle').count(),20);
    assert.equal(await page.locator('#curve-a option').count(),36);
    assert.equal(await page.locator('#curve-b option').count(),36);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`curves width ${width}`);
    if([390,1440].includes(width))await page.screenshot({path:'test-results/curves-zh-'+width+'.png',fullPage:true});
    await page.selectOption('#curve-a','2022-01-31');assert.equal(await value('spread-a'),'+61 bp');
    assert.equal(await value('spread-change'),'+167 bp');
    await page.selectOption('#curve-b','2022-01-31');assert.equal(await value('spread-change'),'0 bp');
    assert.equal(await page.locator('#curve-rows td:last-child').filter({hasText:'0 bp'}).count(),10);
    await page.click('#language');assert.equal(await page.locator('html').getAttribute('lang'),'en');
    assert.equal(await page.locator('h1').innerText(),'The shape of interest rates');
    assert.equal(await page.locator('#curve-a').inputValue(),'2022-01-31');
    await page.click('#curve-reset');assert.equal(await value('spread-change'),'+139 bp');
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`curves English width ${width}`);
    if([390,1440].includes(width))await page.screenshot({path:'test-results/curves-en-'+width+'.png',fullPage:true});
    const csv=await page.request.get(new URL('assets/treasury-monthly.csv',base).href);
    assert.equal(csv.status(),200);
    assert.equal((await csv.text()).trim().split('\n').length,37);
    await page.locator('.breadcrumbs a').click();
    await page.locator('a.card[href="curves/"]').click();await page.waitForURL(/\/curves\/$/);
    assert.equal(await value('spread-a'),'+33 bp');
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
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`futures Chinese width ${width}`);
    if([390,1440].includes(width))await page.screenshot({path:'test-results/futures-zh-'+width+'.png',fullPage:true});
    assert.deepEqual(errors,[]);
    await page.close();
  }
} finally {await browser.close()}
console.log('Browser: 4 viewport sizes, 5 flow scenarios and fixed-income lab, custom/invalid inputs, historical Treasury curves, futures margin, language persistence, 6 pages passed.');
