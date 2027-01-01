import test from 'node:test';
import assert from 'node:assert/strict';
import {keys,groups,quarters,series,observation,compare,reconciliation} from '../docs/assets/fed-etf.mjs';
test('fixed Board vintage, correct independent amounts and true negative transactions',()=>{
 assert.equal(quarters.length,59);assert.equal(quarters[0],'2012:Q1');assert.equal(quarters.at(-1),'2026:Q3');
 assert.equal(series('total','recent').length,19);assert.equal(series('total','full').length,59);assert.deepEqual(series('unknown'),[]);
 const latest=observation('2026:Q3','total');assert.deepEqual([latest.stock,latest.saar,latest.nsa],[16149621,1966405,499961]);assert.notEqual(latest.nsa,latest.saar/4);
 const eq=observation('2026:Q3','equities'),mm=observation('2026:Q3','money_market');
 assert.deepEqual([eq.stock,eq.saar,eq.nsa],[13133973,1212181,311405]);assert.deepEqual([mm.stock,mm.saar,mm.nsa],[63499,10668,2667]);
 assert.equal(observation('2026:Q2','commodity').nsa,-6745);assert.equal(observation('2026:Q2','commodity').saar,-26980);
 assert.deepEqual(compare('2026:Q3','2022:Q1','total').delta,{stock:9135115,saar:1096153,nsa:303700,share:0});
 assert.deepEqual(compare('2026:Q3','2026:Q3','total').delta,{stock:0,saar:0,nsa:0,share:0});
 assert.equal(observation('2026:Q4','total'),null);assert.equal(compare('invalid','2026:Q3','total'),null);
});
test('asset exact sums and no misuse of nonadditive objectives SAAR',()=>{
 for(const q of quarters){
  assert.deepEqual(reconciliation(q,'assets'),{stock:0,saar:0,nsa:0});
  const r=reconciliation(q,'objectives');assert.ok(Math.abs(r.stock)<=2&&Math.abs(r.nsa)<=2);
  for(const m of ['stock','nsa','saar'])assert.equal(observation(q,'total')[m],observation(q,'shares')[m]);
 }
 assert.deepEqual(reconciliation('2026:Q3','objectives'),{stock:-1,saar:86757,nsa:0});
 assert.deepEqual(reconciliation('2025:Q4','objectives'),{stock:0,saar:-176440,nsa:-1});
});
