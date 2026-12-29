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
    for(const route of ['flows/','methodology/','']){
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
    assert.deepEqual(errors,[]);
    await page.close();
  }
} finally {await browser.close()}
console.log('Browser: 4 viewport sizes, 5 scenarios, custom/invalid inputs, language persistence, 3 pages passed.');
