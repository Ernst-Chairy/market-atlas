import {rows,observation,comparison,numeric,lineSegments} from './cpi.mjs?v=75150a70098c';
import {translate as t} from './lang.mjs';
const $=id=>document.getElementById(id),ns='http://www.w3.org/2000/svg';
const f=(v,unit='%')=>v===null?'—':Number(v).toFixed(2)+unit;
function node(s,tag,attrs={},txt=''){const n=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);n.textContent=txt;s.append(n);return n}
const month=$('cpi-month'),tenor=$('cpi-tenor'),small=matchMedia('(max-width:680px)');
const gaps=[...document.querySelectorAll('#cpi-study [data-gap-month]')];
for(const r of rows){const o=document.createElement('option');o.value=r.month;o.textContent=r.month;month.append(o)}
month.value='2026-11';
function render(){
 const r=comparison(month.value,tenor.value);if(!r)return;
 const status={available:t('本月及去年同月指数均已公布','Both index levels published'),missing_current:t('2025年10月未采集，指数及同比均缺失','October 2025 not collected; index and YoY unavailable'),missing_prior:t('本月指数已公布，但去年同月缺失；同比不可算','Current index published, but prior-year month is missing; YoY unavailable'),not_published:t('截至提取日尚未公布CPI','CPI not yet published at retrieval')};
 $('cpi-status').textContent=status[r.cpi_status];$('cpi-status').dataset.status=r.cpi_status;
 $('cpi-period').textContent=r.month;
 $('cpi-h').textContent=f(r.headline_yoy_pct);
 $('cpi-c').textContent=f(r.core_yoy_pct);
 $('cpi-p').textContent=f(r.proxyPct,t(' 个百分点',' pp'));
 $('cpi-tenor-readout').textContent=t(tenor.value+'年同期限国债利差',tenor.value+'-year matched-maturity Treasury spread');
 $('cpi-h-index').textContent=r.headline_index??'—';$('cpi-h-prior').textContent=r.headline_prior??'—';
 $('cpi-c-index').textContent=r.core_index??'—';$('cpi-c-prior').textContent=r.core_prior??'—';
 $('cpi-current-month').textContent=r.month;$('cpi-prior-month').textContent=(Number(r.month.slice(0,4))-1)+r.month.slice(4);
 $('cpi-treasury-date').textContent=r.treasury_date;$('cpi-treasury-date').dateTime=r.treasury_date;
 for(const gap of gaps)gap.setAttribute('aria-pressed',String(gap.dataset.gapMonth===r.month));
 $('cpi-gap-result').textContent=r.month+' · '+t('全项目同比 ','Headline YoY ')+f(r.headline_yoy_pct)+' · '+t('核心同比 ','Core YoY ')+f(r.core_yoy_pct)+' · '+t(tenor.value+'年利差 ',tenor.value+'-year spread ')+f(r.proxyPct,t(' 个百分点',' pp'));
 const s=$('cpi-chart');s.replaceChildren();
 // Two distinct vertical scales, exactly the same source-month x coordinate.
 const width=small.matches?360:720,height=405,L=48,R=width-18,x=i=>L+(R-L)*i/(rows.length-1);
 s.setAttribute('viewBox',`0 0 ${width} ${height}`);
 const selected=rows.indexOf(observation(r.month));
 function lane({key,top,bottom,step,series,unit,caption,boundsValues}){
  const vals=(boundsValues??series.flatMap(a=>a[1])).map(numeric).filter(v=>v!==null);
  const lo=Math.min(0,step*Math.floor(Math.min(...vals)/step)),hi=Math.max(lo+step,step*Math.ceil(Math.max(...vals)/step));
  const y=v=>bottom-(bottom-top)*(v-lo)/(hi-lo);
  node(s,'rect',{x:L,y:top,width:R-L,height:bottom-top,fill:'#0c193469','data-lane':key});
  node(s,'text',{x:L,y:top-13,fill:'#eadbc3','font-size':13,'data-caption':key},caption);
  for(let v=lo;v<=hi+1e-8;v+=step){
   node(s,'line',{x1:L,x2:R,y1:y(v),y2:y(v),stroke:'#526a88',opacity:'.65'});
   node(s,'text',{x:L-7,y:y(v)+4,'text-anchor':'end',fill:'#d0deef','font-size':11,'data-axis':key},Number(v.toFixed(2))+unit);
  }
  if(key==='cpi'){
   const half=(R-L)/(rows.length-1)/2;
   for(const [i,a] of rows.entries())if(a.cpi_status!=='available'){
    const left=Math.max(L,x(i)-half),right=Math.min(R,x(i)+half);
    node(s,'rect',{x:left,y:top,width:Math.max(1,right-left),height:bottom-top,fill:'#c4b7dd35','data-gap':a.month});
    node(s,'line',{x1:x(i),x2:x(i),y1:top,y2:bottom,stroke:'#d9c7eb','stroke-dasharray':'2 4','stroke-opacity':.55});
   }
  }
  node(s,'line',{x1:x(selected),x2:x(selected),y1:top,y2:bottom,stroke:'#f2e8d1','stroke-dasharray':'4 4','data-selected':key});
  for(const [id,values,color,dash] of series){
   node(s,'path',{d:lineSegments(values,x,y),fill:'none',stroke:color,'stroke-width':'2','stroke-dasharray':dash,'data-series':id});
   const v=numeric(values[selected]);
   if(v!==null){const circle=node(s,'circle',{cx:x(selected),cy:y(v),r:'4',fill:color,'data-marker':id});node(circle,'title',{},r.month+' · '+f(v,key==='proxy'?t(' 个百分点',' pp'):'%'))}
  }
 }
 lane({key:'cpi',top:32,bottom:194,step:2,unit:'%',caption:t('过去12个月CPI同比 · %','Trailing 12-month CPI YoY · %'),series:[['headline',rows.map(a=>a.headline_yoy_pct),'#b7ddff','none'],['core',rows.map(a=>a.core_yoy_pct),'#d8b7ef','5 3']]});
 const proxy=rows.map(a=>a[tenor.value+'y_proxy_bp']/100);
 lane({key:'proxy',top:235,bottom:365,step:1,unit:' pp',boundsValues:rows.flatMap(a=>[a['5y_proxy_bp']/100,a['10y_proxy_bp']/100]),caption:t(tenor.value+'年同期限利差 · 百分点',tenor.value+'-year matched spread · pp'),series:[['proxy',proxy,'#e7c695','none']]});
 rows.forEach((a,i)=>{if(a.month.endsWith('-01')&&(!small.matches||['2022','2024','2026'].includes(a.month.slice(0,4))))node(s,'text',{x:x(i),y:386,fill:'#d0deef','font-size':'12','text-anchor':i?'middle':'start'},a.month.slice(0,4))});
}
month.addEventListener('change',render);tenor.addEventListener('change',render);
$('cpi-reset').addEventListener('click',()=>{month.value='2026-11';tenor.value='10';render()});
for(const gap of gaps)gap.addEventListener('click',()=>{month.value=gap.dataset.gapMonth;render()});
small.addEventListener('change',render);
document.addEventListener('market-language',render);
for(const el of document.querySelectorAll('#cpi-study [data-cpi-live]'))el.hidden=false;
render();
