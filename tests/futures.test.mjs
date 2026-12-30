import test from 'node:test';
import assert from 'node:assert/strict';
import {scenarios,simulate} from '../docs/assets/futures.mjs';
test('same round trip P&L, different capital requirement',()=>{
 const a=simulate(scenarios[0]),b=simulate(scenarios[1]);
 assert.equal(a.total_pnl,0);assert.equal(b.total_pnl,0);
 assert.equal(a.rows[1].before,130000);assert.equal(a.added,70000);assert.equal(b.added,0);
 assert.equal(a.equity,270000);assert.equal(b.equity,200000);
});
test('volatile path requires more cash',()=>{
 const r=simulate(scenarios[2]);assert.equal(r.added,100000);assert.equal(r.equity,300000);
 for(const row of r.rows)assert.equal(row.equity,r.opening+row.cumulative_deposit+row.cumulative_pnl);
});
test('failed call stops before subsequent rebound',()=>{
 const r=simulate(scenarios[3]);assert.equal(r.completed,false);assert.equal(r.rows.length,2);
 assert.equal(r.rows.at(-1).call,70000);assert.equal(r.rows.at(-1).deposit,0);
});
test('equality at maintenance does not trigger a call',()=>{
 const r=simulate({...scenarios[0],prices:[10000,9500]});assert.equal(r.equity,150000);assert.equal(r.added,0);
});
test('short positions reverse price sensitivity',()=>{
 const r=simulate({...scenarios[0],prices:[10000,10700,10000],side:'short'});assert.equal(r.added,70000);assert.equal(r.total_pnl,0);
});
test('validation rejects corrupt or unrealistic input encoding',()=>{
 for(const patch of [{prices:[1]},{prices:[100,0]},{prices:[100,1.2]},{contracts:0},{side:'x'},{cash_limit:-1},{maintenance:200000}])assert.throws(()=>simulate({...scenarios[0],...patch}));
});
