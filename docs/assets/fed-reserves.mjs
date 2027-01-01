import {weeklyReserves} from './fed-reserves-data.mjs';
export const rows=weeklyReserves.map(([date,supply,absorb,reserve,currency,tga,rrp])=>({date,supply,absorb,reserve,currency,tga,rrp,other:absorb-currency-tga-rrp,residual:supply-absorb-reserve}));
export function bridge(a,b){
 if(!a||!b)return null;
 const parts={supply:b.supply-a.supply,currency:a.currency-b.currency,tga:a.tga-b.tga,rrp:a.rrp-b.rrp,other:a.other-b.other,residual:a.residual-b.residual};
 const reserve=b.reserve-a.reserve, sum=Object.values(parts).reduce((x,y)=>x+y,0);
 return {parts,reserve,sum,check:reserve-sum,absorb:b.absorb-a.absorb};
}
