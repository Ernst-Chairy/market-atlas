import {supplyRows,observation,series} from './eia-supply.mjs?v=fce0fc45ba59';
import {translate as t} from './lang.mjs';
const $=id=>document.getElementById(id),select=$('supply-week'),mode=$('supply-mode'),ns='http://www.w3.org/2000/svg';
const cols=['production','netImports','refinerInput','utilization'],colors=['#b4d8eb','#e2bb91','#bbacd9','#8bc9ba'];
const fmt=(n,d=0)=>n===null?'—':n.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const signed=n=>n===null?'—':n>0?'+'+fmt(n):n<0?'−'+fmt(-n):'0';
function svg(s,tag,attrs={},txt=''){const e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));e.textContent=txt;s.append(e);return e}
supplyRows.forEach((r,i)=>{const o=document.createElement('option');o.value=String(i);o.textContent=r[0];select.append(o)});select.value=String(supplyRows.length-1);
function chart(id,fields,labels,step){
 const s=$(id);s.replaceChildren();const all=fields.map(k=>series(mode.value,k)),values=all.flat().filter(v=>v!==null);if(!values.length)return;
 const lo=Math.floor(Math.min(...values)/step)*step,hi=Math.max(lo+step,Math.ceil(Math.max(...values)/step)*step),L=62,R=666,T=18,B=205;
 const x=i=>L+(R-L)*i/(supplyRows.length-1),y=n=>B-(B-T)*(n-lo)/(hi-lo),idx=Number(select.value);
 for(let i=lo;i<=hi;i+=step){svg(s,'line',{x1:L,x2:R,y1:y(i),y2:y(i),stroke:'#536b86','stroke-dasharray':i===0?'3 3':'none',opacity:.5});svg(s,'text',{x:L-7,y:y(i)+4,'text-anchor':'end',fill:'#d5e1ed','font-size':12},fmt(i)+(fields[0]==='utilization'?'%':''))}
 supplyRows.forEach((r,i)=>{if(i===0||r[0].slice(0,4)!==supplyRows[i-1][0].slice(0,4))svg(s,'text',{x:x(i),y:B+20,fill:'#d5e1ed','font-size':12,'text-anchor':i?'middle':'start'},r[0].slice(0,4))});
 svg(s,'line',{x1:x(idx),x2:x(idx),y1:T,y2:B,stroke:'#eadac5','stroke-dasharray':'3 4'});
 fields.forEach((k,j)=>{let d='',prev=false;all[j].forEach((v,i)=>{if(v===null){prev=false;return}d+=(prev?'L':'M')+x(i).toFixed(2)+' '+y(v).toFixed(2)+' ';prev=true});const col=colors[cols.indexOf(k)];svg(s,'path',{d,fill:'none',stroke:col,'stroke-width':1.8,'data-series':k});const v=all[j][idx];if(v!==null){const circle=svg(s,'circle',{cx:x(idx),cy:y(v),r:4,fill:col,'data-marker':k});svg(circle,'title',{},supplyRows[idx][0]+' · '+labels[j]+': '+fmt(v,mode.value==='avg4'?2:k==='utilization'?1:0))}});
}
function render(){
 const r=observation(Number(select.value));if(!r)return;
 cols.forEach(k=>{$('supply-'+k).textContent=fmt(r[k],k==='utilization'?1:0)+(k==='utilization'?'%':'');const avg=r.average4?.[k]??null;$('supply-avg-'+k).textContent=avg===null?'—':fmt(avg,k==='utilization'?3:2)+(k==='utilization'?'%':'')});
 $('supply-partial').textContent=signed(r.partialGap);$('supply-stock').textContent=signed(r.totalStockChange);
 chart('supply-volume-chart',cols.slice(0,3),[t('生产','Production'),t('净进口','Net imports'),t('炼厂原油投入','Refiner input')],5000);
 chart('supply-util-chart',['utilization'],[t('炼厂产能利用率','Refinery utilization')],10);
}
select.addEventListener('change',render);mode.addEventListener('change',render);
$('supply-reset').addEventListener('click',()=>{select.value=String(supplyRows.length-1);mode.value='week';render()});
document.addEventListener('market-language',render);render();
