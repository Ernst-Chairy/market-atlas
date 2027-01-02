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
