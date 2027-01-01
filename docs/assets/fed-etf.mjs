import {rows} from './fed-etf-data.mjs?v=2de41851b2aa';
export const keys=Object.freeze(['total','debt','treasury','municipal','corporate_bonds','money_market','equities','miscellaneous','shares','domestic_equity','world_equity','commodity','hybrid','taxable_bond','municipal_bond']);
export const groups=Object.freeze({assets:Object.freeze(['treasury','municipal','corporate_bonds','money_market','equities','miscellaneous']),objectives:Object.freeze(['domestic_equity','world_equity','commodity','hybrid','taxable_bond','municipal_bond'])});
export const measures=Object.freeze(['stock','saar','nsa']);
export const quarters=Object.freeze(rows.map(r=>r[0]));
const byQuarter=new Map(rows.map(r=>[r[0],r]));
export function observation(q,key){
 const r=byQuarter.get(q),i=keys.indexOf(key);
 if(!r||i<0)return null;
 const stock=r[1][i],saar=r[2][i],nsa=r[3][i],total=r[1][0];
 return {quarter:q,key,stock,saar,nsa,share:total===0?null:100*stock/total};
}
export function series(key,window='recent'){
 return keys.includes(key)?quarters.filter(q=>window==='full'||q>='2022:Q1').map(q=>observation(q,key)):[];
}
export function compare(a,b,key){
 const A=observation(a,key),B=observation(b,key);if(!A||!B)return null;
 return {A,B,delta:Object.fromEntries([...measures,'share'].map(k=>[k,A[k]===null||B[k]===null?null:A[k]-B[k]]))};
}
export function reconciliation(q,group){
 const list=groups[group],total=observation(q,'total');if(!list||!total)return null;
 return Object.fromEntries(measures.map(m=>[m,total[m]-list.reduce((s,k)=>s+observation(q,k)[m],0)]));
}
