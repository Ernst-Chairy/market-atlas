import test from 'node:test';
import assert from 'node:assert/strict';
import {tradeMonths,tradeAnnual,history,observe,values,format,signed} from '../docs/assets/census-trade.mjs';
test('actual months, rounding, calendar comparisons and null propagation',()=>{
 assert.equal(tradeMonths.length,72);assert.equal(history.length,60);assert.equal(tradeAnnual.length,6);
 for(let i=0;i<60;i++)for(const mode of ['balance','exports','imports']){
  const v=observe(i,mode);
  assert.equal(v.date,history[i][0]);
  if(i>=58){assert.equal(v.current,null);assert.equal(v.mom,null);assert.equal(v.delta,null);assert.equal(v.rolling,null);continue;}
  const src=values(tradeMonths[i+12],mode),prior=values(tradeMonths[i],mode),previous=values(tradeMonths[i+11],mode);
  assert.deepEqual(v.current,src);assert.deepEqual(v.delta,src.map((x,k)=>x-prior[k]));assert.deepEqual(v.mom,src.map((x,k)=>x-previous[k]));
  assert.equal(v.delta[0],v.delta[1]+v.delta[2]+v.deltaRounding);
  assert.equal(v.current[0],v.current[1]+v.current[2]+v.rounding);
  for(let k=0;k<3;k++)assert.equal(v.rolling[k],tradeMonths.slice(i+1,i+13).reduce((a,r)=>a+values(r,mode)[k],0));
 }
 const v=observe(57,'balance');assert.deepEqual(v.current,[-120267,-150253,29986]);assert.deepEqual(v.mom,[-15732,-14552,-1180]);assert.deepEqual(v.delta,[-82891,-84954,2062]);assert.equal(v.deltaRounding,1);assert.equal(v.rolling[0],-921689);
 assert.equal(format(null),'—');assert.equal(format(-120267),'−120,267');assert.equal(signed(1),'+1');
 assert.equal(observe(-1,'balance'),null);assert.equal(observe(60,'balance'),null);assert.equal(observe(1,'invalid'),null);
});
