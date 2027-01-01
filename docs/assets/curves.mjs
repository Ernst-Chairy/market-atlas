import {rows} from './treasury-data.mjs';
import {rows as dailyRows} from './treasury-daily-data.mjs';
export const months=[3,6,12,24,36,60,84,120,240,360];
export const dates=rows.map(row=>row[0]);
export const findCurve=date=>dailyRows.find(r=>r[0]===date);
export function compare(a,b){
 if(!a||!b||a.length!==11||b.length!==11)throw new Error('Complete curves required');
 const spread=r=>r[8]-r[4];
 return {a10_2:spread(a),b10_2:spread(b),change:spread(a)-spread(b),
  a10_3:a[8]-a[1],b10_3:b[8]-b[1],deltas:a.slice(1).map((x,i)=>x-b[i+1])};
}
export const bp=n=>n===0?'0 bp':(n>0?'+':'−')+Math.abs(n)+' bp';
export const pct=n=>(n/100).toFixed(2)+'%';
export const history=rows.map(r=>[r[0],r[8]-r[4]]);
export {rows,dailyRows};
