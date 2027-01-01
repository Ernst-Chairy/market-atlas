import {test} from 'node:test';import assert from 'node:assert/strict';
import {levels,changes,correlation,sample,rolling,fullCorrelation} from '../docs/assets/dollar-rates.mjs';
test('real paired date boundaries and observed changes',()=>{
 assert.equal(levels.length,1243);assert.equal(changes.length,1242);
 assert.deepEqual(levels[0],['2022-01-03',1154101,78,163]);assert.deepEqual(levels.at(-1),['2026-12-24',1253748,485,504]);
 assert.ok(changes.some(r=>r.days>1));assert.ok(changes.every(r=>r.days>=1&&!Number.isNaN(r.dollar)));
 assert.ok(!levels.some(r=>r[0]==='2023-11-10'||r[0]>='2026-12-25'));
 assert.equal(changes.at(-1).delta2,485-levels.at(-2)[2]);
 assert.equal(changes.at(-1).delta10,504-levels.at(-2)[3]);
});
test('Pearson exact known outcomes, undefined for variance or invalid arrays',()=>{
 assert.equal(correlation([1,2,3],[2,4,6]),1);assert.equal(correlation([1,2,3],[6,4,2]),-1);
 assert.equal(correlation([1,2,3],[1,0,1]),0);
 for(const [x,y] of [[[1,1],[4,5]],[[1,2],[4,4]],[[1],[1]],[[1,2],[1]],[[1,Infinity],[1,2]]])assert.equal(correlation(x,y),null);
});
test('actual windows, full history and incomplete sample',()=>{
 const end=changes.length-1;
 const targets={2:[-.06236872296265018,.06402896045700911,.20211880769881607,.27850959992089525],10:[-.06558370530148241,.13206739263656347,.20959413485186085,.28986238628806915]};
 for(const tenor of [2,10]){
  for(const [j,w] of [20,60,120].entries()){
   const s=sample(end,w,tenor);assert.ok(Math.abs(s.coefficient-targets[tenor][j])<1e-12);
   assert.equal(s.rows.length,w);assert.equal(s.same+s.opposite+s.zero,w);
   const arr=rolling(w,tenor);assert.equal(arr.length,1242);assert.ok(arr.slice(0,w-1).every(r=>r.value===null));assert.equal(arr.at(-1).value,s.coefficient);
  }
  assert.ok(Math.abs(fullCorrelation(tenor)-targets[tenor][3])<1e-12);
  assert.equal(sample(0,60,tenor).coefficient,null);assert.equal(sample(0,60,tenor).rows.length,1);
 }
 assert.equal(sample(-1,60,2),null);assert.equal(sample(0,21,2),null);assert.equal(sample(0,20,5),null);
});
