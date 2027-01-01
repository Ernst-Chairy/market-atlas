import test from 'node:test';import assert from 'node:assert/strict';
import {weekly,rowAt,netAt,rounding} from '../docs/assets/japan-mof.mjs';
test('source dates and observations remain exact',()=>{
 assert.equal(weekly.length,259);assert.equal(new Set(weekly.map(r=>r[1])).size,259);
 assert.equal(rowAt(258,'outward').total_net,-12297);assert.equal(rowAt(258,'inward').total_net,10827);
 assert.equal(rounding(rowAt(258,'outward')),1);
 assert.equal(rowAt(258,'outward').equity_acquisition,32368);
 assert.equal(rowAt(258,'inward').long_net,-1980);
});
test('complete rolling windows preserve official totals and signs',()=>{
 assert.equal(netAt(258,'outward','total_net',4),5055);
 assert.equal(netAt(258,'inward','total_net',4),713);
 assert.equal(netAt(258,'inward','total_net',13),40282);
 assert.equal(netAt(258,'outward','long_net',13),-23748);
 assert.equal(netAt(0,'outward','total_net',4),null);
 assert.equal(netAt(11,'inward','total_net',13),null);
 assert.notEqual(netAt(12,'inward','total_net',13),null);
});
test('invalid directions, measures, windows and dates rejected',()=>{
 for(const x of [-1,259,1.5])assert.throws(()=>rowAt(x,'outward'),RangeError);
 assert.throws(()=>rowAt(1,'unknown'),RangeError);
 assert.throws(()=>netAt(1,'outward','gross',1),RangeError);
 assert.throws(()=>netAt(1,'inward','total_net',2),RangeError);
});
