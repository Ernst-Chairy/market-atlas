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
// Display helpers retain exact cents. A billion dollars has 100,000,000,000 cents;
// three decimal places are integer multiples of 100,000,000 cents.
export const debtBillions=v=>{
 const mag=v<0n?-v:v,rounded=(mag+50000000n)/100000000n;
 const digits=rounded.toString().padStart(4,'0');
 return (v<0n?'−':'')+digits.slice(0,-3).replace(/\B(?=(\d{3})+(?!\d))/g,',')+'.'+digits.slice(-3);
};
export function debtComposition(v){
 if(!v)return null;
 const shares=[Number(v.A[0])*100/Number(v.A[2]),v.publicShare];
 const abs=n=>n<0n?-n:n;
 const max=v.change.reduce((max,n)=>abs(n)>max?abs(n):max,0n);
 return {shares,shareChange:shares[1]-shares[0],max,residual:v.change[0]+v.change[1]-v.change[2],
  extents:v.change.map(n=>max===0n?0:Number(abs(n))*50/Number(max))};
}
