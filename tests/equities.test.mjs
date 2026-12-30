import test from 'node:test';
import assert from 'node:assert/strict';
import {compare,scenarios} from '../docs/assets/equities.mjs';
test('split and dividend paths are distinct',()=>{const x=compare(scenarios[0]);const r=x.rows.at(-1);assert.equal(r.price_return,'1/25');assert.equal(r.cash_return,'7/100');assert.equal(r.reinvest_return,'1/14');assert.equal(r.reinvest_value,'750000/7');assert.equal(x.rows[1].price_value,x.rows[2].price_value)});
test('reinvestment underperforms in falling example',()=>{const r=compare(scenarios[1]).rows.at(-1);assert.equal(r.cash_return,'-9/20');assert.equal(r.reinvest_return,'-1/2')});
test('reverse split conserves contemporaneous value',()=>{const r=compare(scenarios[2]);assert.equal(r.rows[1].price_value,r.opening);assert.equal(r.rows.at(-1).reinvest_return,'1/10')});
test('same-day split applied before dividend',()=>{const r=compare(scenarios[3]).rows.at(-1);assert.equal(r.cash,'1350');assert.equal(r.cash_value,'59850')});
test('reject incomplete and invalid observations',()=>{const a=scenarios[0].rows[0];assert.throws(()=>compare({rows:[a,{price:100}]}));assert.throws(()=>compare({rows:[a,{...a,price:0}]}));assert.throws(()=>compare({rows:[{...a,dividend:1},a]}));});
