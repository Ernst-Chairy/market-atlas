import {rows} from './cftc-cot-data.mjs?v=e60d418215a0';
export const codes=Object.freeze(['088691','067651','002602']);
export const categories=Object.freeze(['producer','swap','managed','other','nonreportable']);
const marketRows=new Map(codes.map(c=>[c,rows.filter(r=>r[0]===c)]));
const indexed=new Map(rows.map(r=>[r[0]+'|'+r[1],r]));
export function dates(code){return (marketRows.get(code)||[]).map(r=>r[1])}
function decode(r){
 if(!r)return null;
 const [code,date,week,label,oi,pos,reportLong,reportShort]=r;
 const positions=pos.map(([long,short,spread],i)=>({category:categories[i],long,short,spread,net:long-short,share:100*(long-short)/oi}));
 const spread=positions.reduce((s,p)=>s+(p.spread??0),0);
 const totalLong=reportLong+positions[4].long,totalShort=reportShort+positions[4].short;
 return {code,date,week,label,oi,positions,spread,reportLong,reportShort,totalLong,totalShort,netBalance:positions.reduce((s,p)=>s+p.net,0)};
}
export function observation(code,date){return decode(indexed.get(code+'|'+date))}
export function series(code,category){
 const i=categories.indexOf(category);if(i<0)return[];
 return (marketRows.get(code)||[]).map(r=>{const o=decode(r);return {date:o.date,oi:o.oi,...o.positions[i]}});
}
export function compare(code,a,b,category){
 const i=categories.indexOf(category),first=observation(code,a),second=observation(code,b);
 if(i<0||!first||!second)return null;
 const A=first.positions[i],B=second.positions[i];
 return {first,second,A,B,netChange:A.net-B.net,shareChange:A.share-B.share,oiChange:first.oi-second.oi};
}
