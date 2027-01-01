import test from 'node:test';import assert from 'node:assert/strict';
import {rows,available,observation,comparison,lineSegments} from '../docs/assets/cpi.mjs';
test('frozen monthly history preserves all three unavailable YoY months and Treasury observations',()=>{
 assert.equal(rows.length,60);assert.equal(available,57);
 assert.equal(observation('2025-10').headline_index,null);assert.equal(observation('2026-10').headline_index,'337.511');
 assert.equal(observation('2026-10').headline_yoy_pct,null);assert.equal(observation('2026-12').core_yoy_pct,null);
 assert.equal(comparison('2026-11',10).proxyPct,2.15);assert.equal(comparison('2026-11',5).proxyPct,2.17);
 assert.equal(comparison('2026-12',5).proxyPct,2.22);assert.equal(comparison('2026-11',30),null);
 assert.equal(comparison('1900-01',10),null);
});
test('chart never bridges missing observations or treats zero as missing',()=>{
 assert.equal(lineSegments([1,null,0,2,'',3],i=>i,v=>v),'M0.00 1.00 M2.00 0.00 L3.00 2.00 M5.00 3.00 ');
 assert.equal(lineSegments(rows.map(r=>r.headline_yoy_pct),i=>i,v=>v).match(/M/g).length,3);
});
