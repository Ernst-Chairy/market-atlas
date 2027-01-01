import {pairedLevels} from './dollar-rates-data.mjs';
export const levels=pairedLevels;
export const changes=levels.slice(1).map((b,i)=>{
 const a=levels[i];return {previous:a[0],date:b[0],days:(Date.parse(b[0])-Date.parse(a[0]))/86400000,index:b[1]/10000,previousIndex:a[1]/10000,
 dollar:(b[1]-a[1])/a[1]*100,rate2:b[2],rate10:b[3],delta2:b[2]-a[2],delta10:b[3]-a[3]};
});
export function correlation(x,y){
 if(x.length!==y.length||x.length<2||!x.every(Number.isFinite)||!y.every(Number.isFinite))return null;
 const mx=x.reduce((s,v)=>s+v,0)/x.length,my=y.reduce((s,v)=>s+v,0)/y.length;
 let xx=0,yy=0,xy=0;
 for(let i=0;i<x.length;i++){const a=x[i]-mx,b=y[i]-my;xx+=a*a;yy+=b*b;xy+=a*b}
 return xx>0&&yy>0?Math.max(-1,Math.min(1,xy/Math.sqrt(xx*yy))):null;
}
export function sample(end,window,tenor){
 if(!Number.isInteger(end)||end<0||end>=changes.length||![20,60,120].includes(window)||![2,10].includes(tenor))return null;
 const rows=changes.slice(Math.max(0,end-window+1),end+1),key=tenor===2?'delta2':'delta10';
 let same=0,opposite=0,zero=0;
 for(const r of rows){const p=Math.sign(r.dollar)*Math.sign(r[key]);if(p>0)same++;else if(p<0)opposite++;else zero++}
 const coefficient=rows.length===window?correlation(rows.map(r=>r.dollar),rows.map(r=>r[key])):null;
 return {rows,key,coefficient,same,opposite,zero,complete:rows.length===window,first:rows[0].previous,last:rows.at(-1).date};
}
export function rolling(window,tenor){
 return changes.map((r,i)=>({date:r.date,value:sample(i,window,tenor)?.coefficient??null}));
}
export function fullCorrelation(tenor){
 if(![2,10].includes(tenor))return null;const key=tenor===2?'delta2':'delta10';
 return correlation(changes.map(r=>r.dollar),changes.map(r=>r[key]));
}
