import {test} from 'node:test';import assert from 'node:assert/strict';
import {stocks,compare,composition,prior52} from '../docs/assets/eia-crude.mjs';
test('real EIA inventory coverage, latest and composition',()=>{
 assert.equal(stocks.length,260);
 assert.deepEqual(stocks[0],{date:'2022-01-07',total:1006680,commercial:413298,spr:593382});
 assert.deepEqual(stocks.at(-1),{date:'2026-12-25',total:684010,commercial:428269,spr:255741});
 assert.equal(Math.min(...stocks.map(r=>r.commercial)),404508);assert.equal(Math.max(...stocks.map(r=>r.commercial)),481180);
 for(const r of stocks){assert.equal(r.total,r.commercial+r.spr);const p=composition(r);assert.ok(Math.abs(p.commercial+p.spr-100)<1e-10);}
 assert.ok(Math.abs(composition(stocks.at(-1)).commercial-62.611511527609245)<1e-10);
 assert.equal(composition({total:0}),null);
});
test('all ordered pairs reconcile exactly, including same/reverse, latest and full',()=>{
 for(const a of stocks)for(const b of stocks){const v=compare(a,b);assert.equal(v.residual,0);assert.equal(v.total,v.commercial+v.spr);}
 assert.deepEqual(compare(stocks.at(-2),stocks.at(-1)),{total:1254,commercial:4960,spr:-3706,residual:0});
 assert.deepEqual(compare(stocks[0],stocks.at(-1)),{total:-322670,commercial:14971,spr:-337641,residual:0});
 assert.deepEqual(compare(stocks.at(-1),stocks[0]),{total:322670,commercial:-14971,spr:337641,residual:0});
 assert.equal(compare(null,stocks[0]),null);
});
test('actual 52-week observations, no fabricated missing comparator',()=>{
 for(let i=0;i<52;i++)assert.equal(prior52(i),null);
 for(let i=52;i<stocks.length;i++){const p=prior52(i);assert.equal(Date.parse(stocks[i].date)-Date.parse(p.reference.date),364*86400000);assert.equal(p.change.residual,0);}
 assert.deepEqual(prior52(259),{reference:{date:'2025-12-26',total:836107,commercial:422888,spr:413219},change:{total:-152097,commercial:5381,spr:-157478,residual:0}});
 assert.equal(prior52(260),null);
});
