import {test} from 'node:test';
import assert from 'node:assert/strict';
import {rows,dailyRows,dates,findCurve,compare,pct,bp,history} from '../docs/assets/curves.mjs';
test('actual documented dates and values',()=>{
 assert.equal(rows.length,60);
 const a=findCurve('2024-12-31'),b=findCurve('2023-06-30');
 assert.equal(pct(a[8]),'4.58%');
 assert.equal(compare(a,b).change,139);
 assert.equal(bp(compare(a,b).b10_2),'−106 bp');
 assert.equal(compare(a,b).a10_3,21);
});
test('same date comparison has no change, reverse antisymmetric',()=>{
 const a=findCurve("2024-12-31"), b=rows[17];
 assert.deepEqual(compare(a,a).deltas,Array(10).fill(0));
 assert.deepEqual(compare(a,b).deltas,compare(b,a).deltas.map(v=>-v));
 assert.equal(compare(b,a).change,-139);
 assert.throws(()=>compare(findCurve('2027-01-01'),b));
 assert.equal(history.at(-1)[1],23);
});
test('daily archive and latest published observation',()=>{
 assert.equal(dailyRows.length,1248);
 assert.equal(dailyRows[0][0],'2022-01-03');
 assert.equal(new Set(dailyRows.map(r=>r[0])).size,1248);
 assert.equal(findCurve('2026-12-31')[8],521);
 assert.equal(compare(findCurve('2026-12-31'),findCurve('2023-06-30')).change,129);
 assert.equal(findCurve('2026-12-30')[8],506);
});
