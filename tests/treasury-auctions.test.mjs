import {test} from 'node:test';import assert from 'node:assert/strict';
import {auctions,byTerm,shares,compare} from '../docs/assets/treasury-auctions.mjs';
test('source original term, actual remaining term, no missing month fabrication',()=>{
 assert.equal(auctions.length,178);assert.equal(new Set(auctions.map(r=>r.cusip+' '+r.issue)).size,178);
 assert.deepEqual(['2-Year','5-Year','10-Year'].map(t=>byTerm(t).length),[59,59,60]);
 const special=auctions.filter(r=>r.special);
 assert.equal(special.length,1);assert.equal(special[0].date,'2026-01-26');assert.equal(special[0].cusip,'91282CGH8');
 assert.equal(special[0].original,'5-Year');assert.equal(special[0].remaining,'2-Year');assert.equal(special[0].reopening,true);
 assert.equal(byTerm('2-Year').some(r=>r.date.startsWith('2026-01')),false);
 assert.equal(byTerm('5-Year').some(r=>r.date.startsWith('2022-01')||r.date.startsWith('2025-02')),false);
 assert.equal(byTerm('10-Year').filter(r=>r.remaining==='9-Year 10-Month').length,20);
 assert.equal(byTerm('10-Year').filter(r=>r.remaining==='9-Year 11-Month').length,20);
 assert.equal(auctions.filter(r=>r.insidePublished===null).length,170);
});
test('competitive awards reconcile, SOMA outside, null not zero, exact latest high yields',()=>{
 for(const r of auctions){
  assert.equal(r.dealer+r.direct+r.indirect,r.competitive);
  assert.equal(r.competitive+r.noncompetitive,r.insideDerived);
  assert.equal(r.insideDerived+r.soma,r.grand);
  const s=shares(r);assert.ok(Math.abs(s.dealer+s.direct+s.indirect-100)<1e-10);
  if(r.insidePublished!==null)assert.equal(r.insidePublished,r.insideDerived);
 }
 const [a,b,c]=['2-Year','5-Year','10-Year'].map(t=>byTerm(t).at(-1));
 assert.deepEqual([a.highYield,b.highYield,c.highYield],[4864,4888,4977]);
 assert.deepEqual([a.cover,b.cover,c.cover],[247,226,264]);
 assert.deepEqual([a.insideDerived,b.insideDerived,c.insideDerived],[69000000000,70000002500,39000052500]);
 assert.deepEqual([a.soma,b.soma,c.soma],[6797138600,6895647800,0]);
 assert.equal(shares({competitive:0}),null);assert.equal(shares({competitive:10,dealer:5,direct:2,indirect:1}),null);
});
test('A/B comparisons enforce original term and signal noncomparable residual maturity',()=>{
 const special=auctions.find(r=>r.special),normal=byTerm('5-Year').at(-1),c=compare(special,normal);
 assert.equal(c.special,true);assert.equal(c.sameRemaining,false);assert.equal(c.yieldDelta,(normal.highYield-special.highYield)/10);
 assert.equal(compare(normal,normal).yieldDelta,0);assert.equal(compare(normal,normal).insideDelta,0);
 assert.equal(compare(normal,byTerm('2-Year').at(-1)),null);
 assert.equal(compare(normal,special).yieldDelta,-c.yieldDelta);
});
