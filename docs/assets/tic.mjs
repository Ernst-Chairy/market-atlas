import {rows} from './tic-data.mjs';
export const assets=['total','treas','agcy','corp','eqty'];
export const dates=rows.slice(1).map(r=>r[0]);
export function period(asset,start,end){return periodForRows(rows,asset,start,end)}
export function periodForRows(rows,asset,start,end){
 const i=rows.findIndex(r=>r[0]===start),j=rows.findIndex(r=>r[0]===end),k=1+assets.indexOf(asset)*3;
 if(!assets.includes(asset)||i<1||j<i)throw Error('invalid asset or period');
 const ledger=[];
 for(let n=i;n<=j;n++){
  const opening=rows[n-1][k],[closing,net,valuation]=rows[n].slice(k,k+3);
  if(![opening,closing,net,valuation].every(Number.isSafeInteger))throw Error('missing or malformed data');
  const change=closing-opening;
  ledger.push({date:rows[n][0],opening,closing,change,net,valuation,residual:change-net-valuation});
 }
 const opening=ledger[0].opening,closing=ledger.at(-1).closing,change=closing-opening,net=ledger.reduce((s,r)=>s+r.net,0),valuation=ledger.reduce((s,r)=>s+r.valuation,0);
 return {opening,closing,change,net,valuation,residual:change-net-valuation,ledger};
}
export {rows};
