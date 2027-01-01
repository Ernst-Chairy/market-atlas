import {rows} from './treasury-bill-data.mjs?v=d1ec63274e70';
export const maturities=Object.freeze([4,6,8,13,17,26,52]);
export const dates=Object.freeze(rows.map(r=>r[0]));
const byDate=new Map(rows.map(r=>[r[0],r]));
const diff=(a,b)=>a===null||b===null?null:a-b;
export function observation(date,weeks){
 const i=maturities.indexOf(Number(weeks)),r=byDate.get(date);
 if(i<0||!r)return null;
 const discount=r[1+i*2],coupon=r[2+i*2];
 return {date,discount,coupon,gap:diff(coupon,discount)};
}
export function series(weeks){
 return maturities.includes(Number(weeks))?dates.map(date=>observation(date,weeks)):[];
}
export function compare(a,b,weeks){
 const first=observation(a,weeks),second=observation(b,weeks);
 if(!first||!second)return null;
 return {first,second,delta:Object.fromEntries(['discount','coupon','gap'].map(k=>[k,diff(first[k],second[k])]))};
}
export function coverage(weeks){
 const all=series(weeks),valid=all.filter(r=>r.gap!==null);
 if(!valid.length)return {count:0,total:all.length,first:null,last:null,min:null,max:null};
 return {count:valid.length,total:all.length,first:valid[0].date,last:valid.at(-1).date,min:Math.min(...valid.map(r=>r.gap)),max:Math.max(...valid.map(r=>r.gap))};
}
