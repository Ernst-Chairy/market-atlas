import {noteAuctions} from './treasury-auctions-data.mjs';
export const auctions=noteAuctions;
export const byTerm=term=>auctions.filter(r=>r.original===term);
export function shares(r){
 if(!r||!Number.isSafeInteger(r.competitive)||r.competitive<=0||[r.dealer,r.direct,r.indirect].some(v=>!Number.isSafeInteger(v)||v<0)||r.dealer+r.direct+r.indirect!==r.competitive)return null;
 return {dealer:100*r.dealer/r.competitive,direct:100*r.direct/r.competitive,indirect:100*r.indirect/r.competitive};
}
export function compare(a,b){
 if(!a||!b||a.original!==b.original)return null;
 return {yieldDelta:(b.highYield-a.highYield)/10,coverDelta:(b.cover-a.cover)/100,insideDelta:b.insideDerived-a.insideDerived,sameRemaining:a.remaining===b.remaining,special:a.special||b.special};
}
