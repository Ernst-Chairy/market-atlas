import test from 'node:test';import assert from 'node:assert/strict';
import {supplyRows,observation,series} from '../docs/assets/eia-supply.mjs';
test('published week, descriptive four-week arithmetic means, distinct stock and partial flow',()=>{
 assert.equal(supplyRows.length,260);const o=observation(259);
 assert.deepEqual(o,{date:'2026-12-25',production:14156,netImports:2157,refinerInput:17258,utilization:97.3,partialGap:-945,totalStockChange:1254,average4:{production:14191.75,netImports:2192.75,refinerInput:17338.25,utilization:97.525}});
 assert.equal(observation(0).totalStockChange,null);assert.equal(observation(2).average4,null);
 assert.notEqual(observation(3).average4,null);assert.equal(observation(-1),null);assert.equal(observation(260),null);
});
test('series has no fabricated first three four-week values',()=>{
 for(const name of ['production','netImports','refinerInput','utilization']){
  assert.equal(series('week',name).length,260);
  assert.deepEqual(series('avg4',name).slice(0,3),[null,null,null]);
  assert.equal(series('avg4',name).filter(v=>v!==null).length,257);
 }
 assert.deepEqual(series('bad','production'),[]);
});
