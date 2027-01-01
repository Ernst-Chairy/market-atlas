import test from 'node:test';
import assert from 'node:assert/strict';
import {codes,categories,dates,observation,series,compare} from '../docs/assets/cftc-cot.mjs';
test('exact contract codes, date bounds, genuine net position and missing dates',()=>{
 assert.deepEqual(codes,['088691','067651','002602']);assert.equal(categories.length,5);
 for(const c of codes){assert.equal(dates(c).length,262);assert.equal(dates(c)[0],'2022-01-04');assert.equal(dates(c).at(-1),'2026-12-28')}
 const gold=observation('088691','2026-12-28');assert.equal(gold.oi,370175);
 assert.equal(gold.positions[2].net,104473);assert.equal(gold.positions[2].spread,34780);
 assert.equal(gold.positions[0].spread,null);assert.equal(gold.positions[4].spread,null);
 assert.equal(observation('067651','2026-12-28').positions[2].net,-853);
 assert.equal(observation('002602','2026-12-28').positions[2].net,-249304);
 assert.equal(observation('088691','2026-12-23'),null);assert.equal(observation('088691','2026-12-30'),null);
 assert.equal(observation('unknown','2026-12-28'),null);assert.deepEqual(dates('unknown'),[]);
 assert.equal(compare('088691','2026-12-28','2022-01-04','managed').netChange,24965);
 assert.equal(compare('088691','2026-12-28','2026-12-28','managed').shareChange,0);
 assert.equal(compare('088691','2026-12-28','invalid','managed'),null);assert.deepEqual(series('088691','unknown'),[]);
});
test('all 786 snapshots reconcile without doubling the spreading count or nonreporting residual',()=>{
 for(const c of codes)for(const d of dates(c)){
  const r=observation(c,d);assert.equal(r.totalLong,r.oi);assert.equal(r.totalShort,r.oi);assert.equal(r.netBalance,0);
  assert.equal(r.positions.slice(0,4).reduce((s,p)=>s+p.long,0)+r.spread,r.reportLong);
  assert.equal(r.positions.slice(0,4).reduce((s,p)=>s+p.short,0)+r.spread,r.reportShort);
  assert.ok(Math.abs(r.positions.reduce((s,p)=>s+p.share,0))<1e-10);
 }
});
