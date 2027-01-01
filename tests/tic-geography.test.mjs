import test from 'node:test';
import assert from 'node:assert/strict';
import {geographicPeriod,locations} from '../docs/assets/tic-geography.mjs';
import {dates,assets} from '../docs/assets/tic.mjs';
test('five reporting-location samples cover all 45 complete months',()=>{
 assert.equal(locations.length,5);
 for(const l of locations)for(const a of assets)for(const d of dates){
  const r=geographicPeriod(l.code,a,d,d);
  assert.equal(r.change,r.net+r.valuation+r.residual);
 }
 const r=geographicPeriod('41408','treas',dates[0],dates.at(-1));
 assert.deepEqual([r.change,r.net,r.valuation,r.residual],[-320132,-336325,13921,2272]);
});
test('location period rejects invalid selection and Jan baseline',()=>{
 for(const args of [['99996','total','2023-02','2026-10'],['13005','total','2023-01','2026-10'],['13005','total','2026-10','2026-09'],['13005','bad','2023-02','2026-10']])assert.throws(()=>geographicPeriod(...args));
});
