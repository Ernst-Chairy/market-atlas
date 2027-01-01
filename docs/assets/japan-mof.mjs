import {keys,weekly} from './japan-mof-data.mjs?v=3014673811b2';
export {keys,weekly};
export const directions=['outward','inward'];
export const netKeys=['equity_net','long_net','short_net','total_net'];
export function rowAt(i,d){
 if(!Number.isInteger(i)||i<0||i>=weekly.length||!directions.includes(d))throw new RangeError('Invalid observed period or direction');
 const r=weekly[i],offset=d==='outward'?2:13;
 return {start:r[0],end:r[1],...Object.fromEntries(keys.map((k,j)=>[k,r[offset+j]]))};
}
export function netAt(i,d,k,window=1){
 if(!netKeys.includes(k)||![1,4,13].includes(window))throw new RangeError('Unknown net field or window');
 rowAt(i,d);
 if(i+1<window)return null;
 let sum=0;
 for(let j=i-window+1;j<=i;j++){
  const r=rowAt(j,d);
  if(r[k]===null)return null;
  if(j>i-window+1&&Date.parse(r.start)-Date.parse(weekly[j-1][1])!==86400000)return null;
  sum+=r[k];
 }
 return sum;
}
export function rounding(r){
 return r.total_net-r.equity_net-r.long_net-r.short_net;
}
