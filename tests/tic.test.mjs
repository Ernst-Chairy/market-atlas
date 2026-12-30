import test from 'node:test';
import assert from 'node:assert/strict';
import {period,dates,assets,rows} from '../docs/assets/tic.mjs';
test('stock and flow can have opposite signs',()=>{const r=period('total','2024-01','2024-01');assert.deepEqual([r.change,r.net,r.valuation,r.residual],[171134,-38812,236482,-26536]);const s=period('total','2026-09','2026-09');assert.deepEqual([s.change,s.net,s.valuation,s.residual],[-153965,191727,-504345,158653])});
test('precise period and component reconciliation',()=>{assert.equal(dates.length,34);assert.equal(rows.length,35);for(const a of assets){for(let i=0;i<dates.length;i++)for(let j=i;j<dates.length;j++){const r=period(a,dates[i],dates[j]);assert.equal(r.change,r.net+r.valuation+r.residual);assert.equal(r.residual,r.ledger.reduce((s,x)=>s+x.residual,0))}}});
test('reject inverted period and missing baseline',()=>{assert.throws(()=>period('total','2023-12','2024-01'));assert.throws(()=>period('total','2024-02','2024-01'));assert.throws(()=>period('bad','2024-01','2024-02'));assert.throws(()=>period('total','2024-01','2026-11'))});
