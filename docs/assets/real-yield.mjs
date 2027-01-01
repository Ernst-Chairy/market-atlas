import {rows} from './treasury-real-data.mjs?v=ced6c851f5a6';
export const maturities=[5,7,10,20,30];
export const dates=rows.map(r=>r[0]);
const byDate=new Map(rows.map(r=>[r[0],r]));
export function observation(date,year){
 const i=maturities.indexOf(Number(year)),r=byDate.get(date);
 if(i<0||!r)return null;
 const nominal=r[1+i],real=r[6+i];
 return {date,nominal,real,proxy:nominal===null||real===null?null:nominal-real};
}
export function series(year){return dates.map(date=>observation(date,year)).filter(Boolean)}
export function compare(a,b,year){
 const first=observation(a,year),second=observation(b,year);
 if(!first||!second)return null;
 const delta=Object.fromEntries(['nominal','real','proxy'].map(key=>[key,first[key]===null||second[key]===null?null:first[key]-second[key]]));
 return {first,second,delta};
}
