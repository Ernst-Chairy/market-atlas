import {laborRows} from './labor-data.mjs?v=c4fe163897aa';
export {laborRows};
const keys=['unemployment','participation','employment'];
const number=x=>x===null?null:Number(x);
export function at(index){
 if(!Number.isInteger(index)||!laborRows[index])return null;
 const r=laborRows[index];return {date:r.month,status:r.status,levels:keys.map(x=>number(r[x+'_pct'])),yoy:keys.map(x=>number(r[x+'_yoy_pp'])),implied:number(r.implied_employment_pct),residual:number(r.observed_minus_implied_pp)};
}
export function series(key){if(!keys.includes(key))return [];return laborRows.map(r=>number(r[key+'_pct']))}
