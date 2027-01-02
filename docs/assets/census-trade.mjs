import {tradeMonths,tradeAnnual} from './census-trade-data.mjs?v=59b529ff9213';
export {tradeMonths,tradeAnnual};
export const history=tradeMonths.slice(12);
const modes={balance:1,exports:4,imports:7};
export function values(row,mode){
 if(!row || !(mode in modes))return null;
 const v=row.slice(modes[mode],modes[mode]+3);
 return v.every(Number.isSafeInteger)?v:null;
}
export function observe(index,mode){
 if(!Number.isInteger(index)||!history[index]||!(mode in modes))return null;
 const row=history[index],i=index+12,current=values(row,mode),previous=values(tradeMonths[i-1],mode),prior=values(tradeMonths[i-12],mode);
 const change=(a,b)=>a&&b?a.map((v,k)=>v-b[k]):null;
 const months=tradeMonths.slice(i-11,i+1).map(r=>values(r,mode));
 const rolling=months.length===12&&months.every(Boolean)?months.reduce((a,b)=>a.map((v,k)=>v+b[k]),[0,0,0]):null;
 const delta=change(current,prior),mom=change(current,previous);
 const residual=a=>a===null?null:a[0]-a[1]-a[2];
 return {date:row[0],current,prior,previous,delta,mom,rolling,rounding:residual(current),deltaRounding:residual(delta),momRounding:residual(mom)};
}
export const format=v=>v===null||v===undefined?'—':(v<0?'−':'')+Math.abs(v).toLocaleString('en-US');
export const signed=v=>v>0?'+'+format(v):format(v);
