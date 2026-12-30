import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultBond,priceBond} from '../docs/assets/bonds.mjs';
const close=(a,b,tol=1e-9)=>assert.ok(Math.abs(a-b)<tol,`${a} vs ${b}`);
test('semiannual par and exact +100bp repricing',()=>{
  const v=priceBond(defaultBond);close(v.price,1000);close(v.shocked,956.2396803451461);close(v.periodCoupon,20);assert.equal(v.rows.length,10);close(v.rows.at(-1).cash,1020);
  close(v.modified,4.491292503121119);close(v.convexity,23.49886538273353);close(v.dv01,0.4491292503121118);
  assert.ok(Math.abs(v.exact-v.quadratic)<Math.abs(v.exact-v.linear));
});
test('zero coupon, zero yield and negative yield',()=>{
  const z=priceBond({...defaultBond,coupon:0,years:10,yieldPct:0,shockBps:0});close(z.price,1000);close(z.macaulay,10);close(z.modified,10);close(z.exact,0);assert.equal(z.rows.length,20);
  const q=priceBond({...defaultBond,coupon:0,years:5,frequency:1,yieldPct:-1,shockBps:-300});assert.ok(q.shocked>q.price&&q.price>1000);close(q.macaulay,5);
});
test('durations and convexity agree with central finite differences',()=>{
  const p=priceBond(defaultBond),h=0.00001;
  const down=priceBond({...defaultBond,yieldPct:defaultBond.yieldPct-h*100}).price;
  const up=priceBond({...defaultBond,yieldPct:defaultBond.yieldPct+h*100}).price;
  close(-(up-down)/(2*h*p.price),p.modified,1e-6);
  close((up+down-2*p.price)/(h*h*p.price),p.convexity,.0001);
  assert.ok(priceBond({...defaultBond,shockBps:-100}).exact>Math.abs(p.exact));
});
test('bounds, missing and range',()=>{
  for(const invalid of [{face:0},{coupon:-1},{years:1.5},{years:31},{frequency:3},{yieldPct:NaN},{shockBps:301},{yieldPct:-3}])assert.throws(()=>priceBond({...defaultBond,...invalid}),RangeError);
  assert.ok(Number.isFinite(priceBond({...defaultBond,face:1000000,years:30,coupon:20,yieldPct:-2,shockBps:-300}).price));
});
