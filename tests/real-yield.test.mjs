import test from 'node:test';
import assert from 'node:assert/strict';
import {dates,maturities,observation,series,compare} from '../docs/assets/real-yield.mjs';
test('exact published dates and observations, including negative real yield',()=>{
 assert.equal(dates.length,1248);assert.deepEqual(maturities,[5,7,10,20,30]);
 assert.deepEqual(observation('2022-01-03',10),{date:'2022-01-03',nominal:163,real:-97,proxy:260});
 assert.deepEqual(observation('2026-12-31',10),{date:'2026-12-31',nominal:521,real:301,proxy:220});
 assert.deepEqual(compare(dates.at(-1),dates[0],10).delta,{nominal:358,real:398,proxy:-40});
 assert.deepEqual(compare(dates[0],dates[0],5).delta,{nominal:0,real:0,proxy:0});
 assert.equal(observation('2022-01-01',10),null);assert.equal(observation(dates[0],2),null);
 assert.equal(compare(dates.at(-1),'invalid',10),null);assert.deepEqual(series(2),[]);
});
test('all five tenors and joined series exact',()=>{
 for(const m of maturities){const s=series(m);assert.equal(s.length,1248);for(const o of s)assert.equal(o.nominal-o.real,o.proxy)}
});
