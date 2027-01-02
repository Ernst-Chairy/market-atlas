import test from 'node:test';
import assert from 'node:assert/strict';
import {laborRows,at,series} from '../docs/assets/labor.mjs';
test('published levels and gaps, not zero fill',()=>{
 assert.equal(laborRows.length,60);
 const last=at(58);assert.deepEqual(last.levels,[4,61.8,59.3]);assert.deepEqual(last.yoy,[-.5,-.7,-.3]);
 assert.equal(last.implied,59.328);assert.equal(last.residual,-.028);
 const m=at(45);assert.equal(m.date,'2025-10');assert.deepEqual(m.levels,[null,null,null]);
 assert.equal(at(57).date,'2026-10');assert.deepEqual(at(57).yoy,[null,null,null]);
 assert.equal(at(59).status,'not_published');
 assert.equal(series('unemployment').filter(x=>x===null).length,2);assert.equal(at(-1),null);
});
