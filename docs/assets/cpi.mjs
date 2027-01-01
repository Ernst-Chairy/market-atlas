import {rows} from './cpi-data.mjs?v=df024dc19615';
export {rows};
export const seriesKeys=['headline_yoy_pct','core_yoy_pct'];
export const available=rows.filter(r=>r.cpi_status==='available').length;
export const observation=month=>rows.find(r=>r.month===month)||null;
export function comparison(month,tenor){
 if(!['5','10'].includes(String(tenor)))return null;
 const r=observation(month);if(!r)return null;
 return {...r,proxyPct:r[tenor+'y_proxy_bp']/100};
}
export const numeric=v=>v===null||v===''||v===undefined?null:Number(v);
export function lineSegments(values,x,y){
 let d='',prev=false;
 values.forEach((value,i)=>{const v=numeric(value);if(v===null){prev=false;return;}d+=(prev?'L':'M')+x(i).toFixed(2)+' '+y(v).toFixed(2)+' ';prev=true;});
 return d;
}
