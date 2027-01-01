import {rows,observation,comparison,numeric,lineSegments} from './cpi.mjs?v=75150a70098c';
import {translate as t} from './lang.mjs';
const $=id=>document.getElementById(id),ns='http://www.w3.org/2000/svg';
const f=(v,unit='%')=>v===null?'—':Number(v).toFixed(2)+unit;
function node(s,tag,attrs={},txt=''){const n=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);n.textContent=txt;s.append(n);return n}
const month=$('cpi-month'),tenor=$('cpi-tenor');
for(const r of rows){const o=document.createElement('option');o.value=r.month;o.textContent=r.month;month.append(o)}
month.value='2026-11';
function render(){
 const r=comparison(month.value,tenor.value);if(!r)return;
 const status={available:t('本月及去年同月指数均已公布','Both index levels published'),missing_current:t('2025年10月未采集，指数及同比均缺失','October 2025 not collected; index and YoY unavailable'),missing_prior:t('本月指数已公布，但去年同月缺失；同比不可算','Current index published; prior-year month missing, YoY unavailable'),not_published:t('截至提取日尚未公布CPI','CPI not yet published at retrieval')};
 $('cpi-status').textContent=status[r.cpi_status];
 $('cpi-h').textContent=f(r.headline_yoy_pct);
 $('cpi-c').textContent=f(r.core_yoy_pct);
 $('cpi-p').textContent=f(r.proxyPct,t(' 个百分点',' pp'));
 $('cpi-h-index').textContent=r.headline_index??'—';$('cpi-h-prior').textContent=r.headline_prior??'—';
 $('cpi-c-index').textContent=r.core_index??'—';$('cpi-c-prior').textContent=r.core_prior??'—';
 $('cpi-treasury-date').textContent=r.treasury_date;
 const s=$('cpi-chart');s.replaceChildren();
 const L=47,R=614,T=20,B=208,x=i=>L+(R-L)*i/(rows.length-1);
 const values=rows.flatMap(a=>[numeric(a.headline_yoy_pct),numeric(a.core_yoy_pct),a[tenor.value+'y_proxy_bp']/100]).filter(v=>v!==null);
 const lo=Math.min(0,2*Math.floor(Math.min(...values)/2)),hi=Math.max(lo+2,2*Math.ceil(Math.max(...values)/2)),y=v=>B-(B-T)*(v-lo)/(hi-lo);
 for(let v=lo;v<=hi;v+=2){node(s,'line',{x1:L,x2:R,y1:y(v),y2:y(v),stroke:'#526a88',opacity:'.55'});node(s,'text',{x:L-7,y:y(v)+4,'text-anchor':'end',fill:'#d0deef','font-size':'12'},v+'%');}
 rows.forEach((a,i)=>{if(a.month.endsWith('-01'))node(s,'text',{x:x(i),y:B+20,fill:'#d0deef','font-size':'12','text-anchor':i?'middle':'start'},a.month.slice(0,4))});
 const selected=rows.indexOf(observation(r.month));
 node(s,'line',{x1:x(selected),x2:x(selected),y1:T,y2:B,stroke:'#f2e8d1','stroke-dasharray':'4 4'});
 const curves=[['headline',rows.map(a=>a.headline_yoy_pct),'#b7ddff'],['core',rows.map(a=>a.core_yoy_pct),'#d8b7ef'],['proxy',rows.map(a=>a[tenor.value+'y_proxy_bp']/100),'#e7c695']];
 for(const [key,values,color] of curves){
   node(s,'path',{d:lineSegments(values,x,y),fill:'none',stroke:color,'stroke-width':'2','data-series':key});
   const v=numeric(values[selected]);
   if(v!==null){const circle=node(s,'circle',{cx:x(selected),cy:y(v),r:'4',fill:color,'data-marker':key});node(circle,'title',{},r.month+' · '+f(v,key==='proxy'?t(' 个百分点',' pp'):'%'))}
 }
}
month.addEventListener('change',render);tenor.addEventListener('change',render);
$('cpi-reset').addEventListener('click',()=>{month.value='2026-11';tenor.value='10';render()});
document.addEventListener('market-language',render);render();
