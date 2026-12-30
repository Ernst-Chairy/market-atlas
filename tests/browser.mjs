import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import {mkdir} from 'node:fs/promises';
const base = process.env.SITE_URL || 'http://127.0.0.1:8000/';
const browser = await chromium.launch({headless:true});
try {
  await mkdir('test-results',{recursive:true});
  for(const width of [320,390,820,1440]){
    const page=await browser.newPage({viewport:{width,height:844}});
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
    for(const route of ['flows/','methodology/','bonds/','']){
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
    assert.deepEqual(errors,[]);
    await page.close();
  }
} finally {await browser.close()}
console.log('Browser: 4 viewport sizes, 5 flow scenarios and fixed-income lab, custom/invalid inputs, language persistence, 4 pages passed.');
