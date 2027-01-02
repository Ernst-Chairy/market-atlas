import test from 'node:test';
import assert from 'node:assert/strict';
import {debtRows,compare,cents,usd} from '../docs/assets/treasury-debt.mjs';
test('monthly source exact cents and comparison',()=>{
 assert.equal(debtRows.length,60);
 assert.equal(debtRows.at(-1)[0],'2026-12-30');
 for(const r of debtRows)assert.equal(cents(r[1])+cents(r[2]),cents(r[3]));
 assert.equal(compare(58,59).change[2],-391296560598n);
 assert.equal(compare(0,59).change[2],1088974490268281n);
 assert.equal(compare(59,59).change[2],0n);
 assert.equal(compare(59,0).change[2],-1088974490268281n);
 assert.equal(usd(compare(58,59).B[2]),'40,902,130,961,921.10');
 assert.equal(usd(-1n),'−0.01');
 assert.equal(compare(-1,59),null);
 assert.throws(()=>cents('1.2'));
});

test('two-shore composition, exact remainder and display rounding for all A/B pairs',async()=>{
 const {debtBillions,debtComposition}=await import('../docs/assets/treasury-debt.mjs');
 assert.equal(debtBillions(-454294599697n),'−4.543');
 assert.equal(debtBillions(62998039099n),'0.630');
 assert.equal(debtBillions(-1n),'−0.000');
 assert.equal(debtBillions(50000000n),'0.001');
 assert.equal(debtBillions(49999999n),'0.000');
 assert.equal(debtBillions(0n),'0.000');
 for(let a=0;a<60;a++)for(let b=0;b<60;b++){
  const v=compare(a,b),c=debtComposition(v),r=debtComposition(compare(b,a));
  assert.equal(c.residual,0n);
  assert.equal(v.change[0]+v.change[1],v.change[2]);
  assert.ok(Math.abs(c.shareChange+r.shareChange)<1e-10);
  assert.equal(c.max,r.max);
  assert.deepEqual(c.extents,r.extents);
  assert.ok(Math.abs(c.shares[0]+c.shareChange-c.shares[1])<1e-10);
  assert.ok(c.shares.every(n=>n>=0&&n<=100));
  if(a===b){assert.equal(c.max,0n);assert.deepEqual(c.extents,[0,0,0]);}
  else assert.ok(Math.abs(Math.max(...c.extents)-50)<1e-9);
 }
 assert.equal(debtComposition(null),null);
});
