import test from 'node:test';
import assert from 'node:assert/strict';
import {interestRows,history,observe,segments,cents,usd,amounts} from '../docs/assets/treasury-interest.mjs';
test('signed exact cents, scope, all same-month comparisons and fiscal resets',()=>{
 assert.equal(interestRows.length,71);assert.equal(history.length,59);
 assert.equal(history.at(-1)[0],'2026-11-30');
 for(let i=0;i<history.length;i++)for(const mode of ['month','fytd']){
  const row=observe(i,mode);assert.equal(row.change[0]+row.change[1],row.change[2]);
  assert.equal(row.current[0]+row.current[1],row.current[2]);
  assert.equal(row.date.slice(5,7),row.priorDate.slice(5,7));
 }
 assert.equal(usd(observe(58,'month').current[2]),'129,743,755,154.42');
 assert.equal(observe(58,'month').change[2],3348910302099n);
 assert.equal(observe(58,'fytd').current[2],24520499843090n);
 assert.equal(observe(56,'fytd').current[2],136039686636601n);
 assert.deepEqual(observe(57,'fytd').current,observe(57,'month').current);
 assert.equal(segments('month').length,1);
 assert.equal(segments('fytd').length,6);
 for(const group of segments('fytd'))assert.ok(group.every(i=>history[i][1]===history[group[0]][1]));
 assert.equal(usd(cents('-0.01')),'−0.01');
 assert.equal(observe(-1,'month'),null);assert.equal(observe(59,'month'),null);assert.equal(observe(0,'bad'),null);
 assert.throws(()=>cents('1.2'));assert.throws(()=>amounts(history[0],'bad'));
});
