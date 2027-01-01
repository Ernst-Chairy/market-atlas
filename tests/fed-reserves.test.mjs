import {test} from 'node:test';import assert from 'node:assert/strict';
import {rows,bridge} from '../docs/assets/fed-reserves.mjs';
test('261 real Wednesdays, published residual and signed other',()=>{
 assert.equal(rows.length,261);
 assert.deepEqual(rows.at(-1),{date:'2026-12-30',supply:6802506,absorb:3848137,reserve:2954369,currency:2539907,tga:925189,rrp:312000,other:71041,residual:0});
 assert.equal(rows[0].date,'2022-01-05');
 assert.equal(Math.min(...rows.map(r=>r.other)),-2810);
 assert.equal(rows.filter(r=>r.residual===0).length,201);
 assert.equal(rows.filter(r=>r.residual===1).length,32);
 assert.equal(rows.filter(r=>r.residual===-1).length,28);
});
test('exact latest week, full history, and 52-week rounding correction',()=>{
 assert.deepEqual(bridge(rows.at(-2),rows.at(-1)),{parts:{supply:-7487,currency:-6649,tga:-52664,rrp:7755,other:7261,residual:0},reserve:-51784,sum:-51784,check:0,absorb:44297});
 assert.equal(bridge(rows[0],rows.at(-1)).reserve,-1074091);
 const y=bridge(rows.at(-53),rows.at(-1));assert.equal(y.reserve,100928);assert.equal(y.parts.residual,1);assert.equal(y.check,0);
 assert.equal(bridge(null,rows[0]),null);
});
test('every ordered date pair reconciles, including reverse and same date',()=>{
 for(const a of rows)for(const b of rows){
  const r=bridge(a,b);assert.equal(r.check,0);assert.equal(r.reserve,b.reserve-a.reserve);
  assert.equal(r.parts.currency,a.currency-b.currency);assert.equal(r.parts.residual,a.residual-b.residual);
 }
 const a=rows[22],b=rows[44];assert.equal(bridge(b,a).reserve,-bridge(a,b).reserve);
 assert.equal(bridge(a,a).sum,0);
});
