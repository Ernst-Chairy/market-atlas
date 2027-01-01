import {crudeStocks} from './eia-crude-data.mjs';
export const stocks=crudeStocks.map(([date,total,commercial,spr])=>({date,total,commercial,spr}));
export function compare(a,b){
 if(!a||!b)return null;
 const total=b.total-a.total,commercial=b.commercial-a.commercial,spr=b.spr-a.spr;
 return {total,commercial,spr,residual:total-commercial-spr};
}
export function composition(r){
 if(!r||r.total<=0)return null;
 return {commercial:r.commercial/r.total*100,spr:r.spr/r.total*100};
}
export function prior52(index){
 if(!Number.isInteger(index)||index<52||index>=stocks.length)return null;
 const a=stocks[index-52],b=stocks[index];
 if(Date.parse(b.date)-Date.parse(a.date)!==364*86400000)return null;
 return {reference:a,change:compare(a,b)};
}
