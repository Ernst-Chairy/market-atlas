import {months} from './dollar-monthly-data.mjs?v=d69f06162d12';
export const observations=Object.freeze(months.map(row=>Object.freeze(row)));
export const groups=Object.freeze(['broad','afe','eme']);
export const firstMonth=observations[0][0],lastMonth=observations.at(-1)[0];
export const defaultStart=observations.findIndex(row=>row[0]==='2021-12');
const valid=i=>Number.isInteger(i)&&i>=0&&i<observations.length;
export function change(from,to){return (to/from-1)*100}
export function normalize(from,to){return to/from*100}
export function comparison(base,at){
 if(!valid(base)||!valid(at)||at<base)return null;
 const a=observations[base],b=observations[at];
 return groups.map((group,i)=>({group,nominal:b[i+1]/10000,real:b[i+4]/10000,
  nominalBase:a[i+1]/10000,realBase:a[i+4]/10000,
  nominalChange:change(a[i+1],b[i+1]),realChange:change(a[i+4],b[i+4])}));
}
export function window(base,end){
 if(!valid(base)||!valid(end)||base>=end)return null;
 const a=observations[base];
 return observations.slice(base,end+1).map((r,i)=>({date:r[0],index:base+i,values:r.slice(1).map((v,j)=>normalize(a[j+1],v))}));
}
// Same y bounds for both panels, with a conventional tick step chosen once
// from all six rebased series. Charts compare level movements, not returns.
export function sharedAxis(rows){
 if(!rows||!rows.length)return null;
 const vs=rows.flatMap(r=>r.values),lo=Math.min(100,...vs),hi=Math.max(100,...vs);
 const raw=Math.max(.2,(hi-lo)/5),magnitude=10**Math.floor(Math.log10(raw));
 const step=[1,2,2.5,5,10].map(n=>n*magnitude).find(n=>n>=raw);
 let min=Math.floor(lo/step)*step,max=Math.ceil(hi/step)*step;
 if(min===max){min-=step;max+=step}
 const ticks=[];for(let i=0;i<=Math.round((max-min)/step);i++)ticks.push(Number((min+i*step).toFixed(6)));
 return {min,max,step,ticks};
}
