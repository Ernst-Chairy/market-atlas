import test from 'node:test';
import assert from 'node:assert/strict';
import {dates,maturities,observation,series,compare,coverage} from '../docs/assets/treasury-bills.mjs';
test('official quotes, missing before inception and genuine zero difference',()=>{
 assert.equal(dates.length,1248);assert.deepEqual(maturities,[4,6,8,13,17,26,52]);
 assert.deepEqual(observation('2026-12-31',4),{date:'2026-12-31',discount:418,coupon:425,gap:7});
 assert.deepEqual(observation('2026-12-31',52),{date:'2026-12-31',discount:459,coupon:482,gap:23});
 assert.equal(observation('2022-01-03',4).gap,0);
 assert.deepEqual(observation('2025-02-14',6),{date:'2025-02-14',discount:null,coupon:null,gap:null});
 assert.equal(observation('2025-02-18',6).gap,8);assert.equal(observation('2022-10-18',17).gap,null);
 assert.equal(observation('2022-10-19',17).gap,12);
 assert.deepEqual(compare(dates.at(-1),dates[0],52).delta,{discount:420,coupon:442,gap:22});
 assert.deepEqual(compare(dates.at(-1),dates[0],6).delta,{discount:null,coupon:null,gap:null});
 assert.deepEqual(compare(dates[0],dates[0],4).delta,{discount:0,coupon:0,gap:0});
 assert.equal(observation('2022-01-01',4),null);assert.equal(observation(dates[0],5),null);assert.equal(compare(dates.at(-1),'invalid',13),null);assert.deepEqual(series(5),[]);
});
test('all seven maturity categories retain missing slots and exact official differences',()=>{
 const expected=[1248,468,1248,1248,1049,1248,1248];
 maturities.forEach((m,i)=>{assert.equal(series(m).length,1248);assert.equal(coverage(m).count,expected[i]);for(const o of series(m))assert.equal(o.gap,o.discount===null||o.coupon===null?null:o.coupon-o.discount)});
 assert.equal(expected.reduce((a,b)=>a+b,0),7757);
 assert.equal(coverage(6).first,'2025-02-18');assert.equal(coverage(17).first,'2022-10-19');
});
