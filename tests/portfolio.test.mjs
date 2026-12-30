import {test} from 'node:test';
import assert from 'node:assert/strict';
import {portfolio,scenarios} from '../docs/assets/portfolio.mjs';
test('balanced worked example and exact components',()=>{const p=portfolio(...scenarios.balanced);assert.equal(p.variance_num,112000000);assert.equal(p.a_num+p.b_num+p.cov_num,p.variance_num);assert.equal(p.stress_num,-1600);assert.equal(p.volatility.toFixed(2),'10.58')});
test('correlation endpoints do not determine a stress shock',()=>{assert.equal(portfolio(...scenarios.together).volatility,16);const p=portfolio(...scenarios.offset);assert.equal(p.volatility,0);assert.equal(p.stress_num,-3000)});
test('fully concentrated and zero-volatility boundary',()=>{assert.equal(portfolio(...scenarios.concentrated).volatility,20);assert.equal(portfolio(0,100,10,-100,-20,-10).volatility,10);assert.equal(portfolio(50,0,0,0,0,0).volatility,0)});
test('reject blank, invalid and noninteger values',()=>{for(const v of [undefined,null,'',NaN,Infinity,-101,101,12.5])assert.throws(()=>portfolio(50,20,10,v,0,0));assert.throws(()=>portfolio(101,20,10,0,0,0));assert.throws(()=>portfolio(50,20,10,0,-101,0))});
