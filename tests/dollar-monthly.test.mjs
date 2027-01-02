import {test} from 'node:test';
import assert from 'node:assert/strict';
import {observations,firstMonth,lastMonth,defaultStart,change,normalize,comparison,window,sharedAxis} from '../docs/assets/dollar-monthly.mjs';
const close=(a,b,eps=1e-8)=>assert.ok(Math.abs(a-b)<eps, a+' != '+b);
test('exact common months and original levels with no Dec estimate',()=>{
 assert.equal(observations.length,251);assert.equal(firstMonth,'2006-01');assert.equal(lastMonth,'2026-11');
 assert.deepEqual(observations[0],['2006-01',1000000,1000000,1000000,1000000,1000000,1000000]);
 assert.deepEqual(observations.at(-1),['2026-11',1227964,1158704,1315982,1174787,1291138,1069136]);
 assert.ok(observations.every((r,i)=>r[0]===new Date(Date.UTC(2006,i,1)).toISOString().slice(0,7)&&r.slice(1).every(v=>Number.isInteger(v)&&v>0)));
});
test('exact percentage ratios from source levels, not index-point differences',()=>{
 assert.equal(defaultStart,191);assert.equal(observations[defaultStart][0],'2021-12');
 const r=comparison(defaultStart,250);
 for(const [i,expected] of [[0,[6.0376755653,6.3197991594]],[1,[7.1556456505,7.8109943771]],[2,[5.028172836,4.8952064377]]]){
  close(r[i].nominalChange,expected[0]);close(r[i].realChange,expected[1]);
 }
 assert.notEqual(r[0].nominal-r[0].nominalBase,r[0].nominalChange);
 assert.equal(change(100,100),0);assert.equal(normalize(72,72),100);
 assert.ok(comparison(100,100).every(x=>x.nominalChange===0&&x.realChange===0));
 assert.ok(comparison(0,250)[2].nominalChange>30&&comparison(0,250)[2].realChange<7);
});
test('all six series independently rebase to 100 and share one valid axis',()=>{
 for(const [a,b] of [[0,250],[defaultStart,250],[249,250],[60,150]]){
  const rows=window(a,b);assert.equal(rows.length,b-a+1);assert.ok(rows[0].values.every(v=>v===100));
  const c=comparison(a,b);
  c.forEach((x,i)=>{close(rows.at(-1).values[i]-100,x.nominalChange);close(rows.at(-1).values[i+3]-100,x.realChange)});
  const axis=sharedAxis(rows);assert.ok(axis.min<=100&&axis.max>=100&&axis.step>0);
  assert.ok(rows.every(r=>r.values.every(v=>v>=axis.min-1e-10&&v<=axis.max+1e-10)));
 }
 for(const r of [[-1,250],[0,251],[250,249],[12.5,14]]){assert.equal(window(...r),null);assert.equal(comparison(...r),null)}
 assert.equal(window(0,0),null);assert.equal(sharedAxis([]),null);
});
