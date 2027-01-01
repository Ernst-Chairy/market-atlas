import test from 'node:test';
import assert from 'node:assert/strict';
import {analyzeInversion,inversionEpisodes,pairs,observedDates} from '../docs/assets/curve-episodes.mjs';
test('real source full-window episode totals and latest spread',()=>{
 const expected=[[541,4,703,4,537,-108,23],[621,8,619,19,534,-189,75],[419,25,804,25,207,-36,17]];
 pairs.forEach((p,i)=>{const r=analyzeInversion(p.key,observedDates[0],observedDates.at(-1));assert.deepEqual([r.negative,r.flat,r.positive,r.episodes.length,r.longest,r.minSpread,r.latest.spread],expected[i]);assert.equal(r.episodes.reduce((a,e)=>a+e.count,0),r.negative)});
});
test('truncation, next zero, no fabricated intervening calendar days',()=>{
 const r=analyzeInversion('10y2y','2023-05-01','2023-05-05');assert.equal(r.longest,5);assert(r.episodes[0].leftCensored&&r.episodes[0].rightCensored);assert.equal(r.episodes[0].nextNonnegative,null);
 const rows=[['Fri',-2],['Mon',-2],['Tue',0],['Wed',-2],['Thu',-2]].map(([d,v],i)=>['2024-01-0'+(i+1),0,0,0,100,0,0,0,100+v,0,0]);
 const x=inversionEpisodes(rows,'10y2y',rows[0][0],rows.at(-1)[0]);assert.equal(x.episodes.length,2);assert.equal(x.minDate,rows[0][0]);assert.equal(x.episodes[0].nextNonnegative.spread,0);assert(x.episodes[1].rightCensored);
 assert.throws(()=>analyzeInversion('bad',observedDates[0],observedDates.at(-1)));
 assert.throws(()=>analyzeInversion('10y2y','2022-01-01',observedDates.at(-1)));
 assert.throws(()=>analyzeInversion('10y2y',observedDates.at(-1),observedDates[0]));
 rows[0][8]=null;assert.throws(()=>inversionEpisodes(rows,'10y2y',rows[0][0],rows.at(-1)[0]));
});
