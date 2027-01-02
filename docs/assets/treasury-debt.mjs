import {debtRows} from './treasury-debt-data.mjs?v=78266c474600';
export {debtRows};
export const cents=v=>{if(!/^\d+\.\d{2}$/.test(v))throw Error('Invalid source dollar amount');return BigInt(v.replace('.',''))};
export function compare(a,b){
 if(!Number.isInteger(a)||!Number.isInteger(b)||!debtRows[a]||!debtRows[b])return null;
 const A=debtRows[a].slice(1).map(cents),B=debtRows[b].slice(1).map(cents);
 const change=B.map((v,i)=>v-A[i]);
 return {dateA:debtRows[a][0],dateB:debtRows[b][0],A,B,change,publicShare:Number(B[0])*100/Number(B[2])};
}
export const usd=v=>{const s=v<0n?'−':'';const a=(v<0n?-v:v).toString().padStart(3,'0');return s+a.slice(0,-2).replace(/\B(?=(\d{3})+(?!\d))/g,',')+'.'+a.slice(-2)};
