import {laborRows,at,series} from './labor.mjs?v=6c59ad64cfd6';
import {translate as t} from './lang.mjs';
const $=id=>document.getElementById(id),sel=$('labor-month'),ns='http://www.w3.org/2000/svg',keys=['unemployment','participation','employment'],colors=['#e9ba8c','#b9d9ee','#b6ceb8'];
const latest=laborRows.reduce((n,r,i)=>r.status==='available'?i:n,0);
laborRows.forEach((r,i)=>{const o=document.createElement('option');o.value=r.month;o.textContent=r.month;sel.append(o)});sel.value=laborRows[latest].month;
const fmt=(v,d=1)=>v===null?'—':Number(v).toFixed(d);
const signed=(v,d=1)=>v===null?'—':(v>0?'+':v<0?'−':'')+fmt(Math.abs(v),d)+' pp';
const svg=(root,tag,attrs={},str='')=>{const e=document.createElementNS(ns,tag);Object.entries(attrs).forEach(([k,v])=>e.setAttribute(k,String(v)));e.textContent=str;root.append(e);return e};
function chart(id,fields,idx){
 const s=$(id);s.replaceChildren();
 const values=fields.map(k=>series(k)).flat().filter(v=>v!==null);
 const step=1,lo=Math.floor(Math.min(...values)/step)*step,hi=Math.max(lo+1,Math.ceil(Math.max(...values)/step)*step);
 const L=54,R=668,T=17,B=170,x=i=>L+(R-L)*i/(laborRows.length-1),y=v=>B-(B-T)*(v-lo)/(hi-lo);
 for(let i=lo;i<=hi;i+=step){svg(s,'line',{x1:L,x2:R,y1:y(i),y2:y(i),stroke:'#a4b7d449'});svg(s,'text',{x:L-7,y:y(i)+4,'text-anchor':'end',fill:'#d5e3f0','font-size':12},i+'%')}
 laborRows.forEach((r,i)=>{if(!i||r.month.slice(0,4)!==laborRows[i-1].month.slice(0,4))svg(s,'text',{x:x(i),y:B+22,'text-anchor':i?'middle':'start',fill:'#d5e3f0','font-size':12},r.month.slice(0,4))});
 svg(s,'line',{x1:x(idx),x2:x(idx),y1:T,y2:B,stroke:'#e8d5bb','stroke-dasharray':'3 4'});
 for(const k of fields){
  const vals=series(k),color=colors[keys.indexOf(k)];let d='',prev=false;
  vals.forEach((v,i)=>{if(v===null){prev=false;return}d+=(prev?'L':'M')+x(i).toFixed(2)+' '+y(v).toFixed(2)+' ';prev=true});
  svg(s,'path',{d,fill:'none',stroke:color,'stroke-width':2,'data-series':k});
  const v=vals[idx];if(v!==null){const c=svg(s,'circle',{cx:x(idx),cy:y(v),r:4,fill:color,'data-marker':k});const title=document.createElementNS(ns,'title');title.textContent=laborRows[idx].month+' · '+fmt(v)+'%';c.append(title)}
 }
}
function render(){
 const idx=laborRows.findIndex(r=>r.month===sel.value),r=at(idx);if(!r)return;
 keys.forEach((k,i)=>{$('labor-'+k).textContent=r.levels[i]===null?'—':fmt(r.levels[i])+'%';$('labor-yoy-'+k).textContent=signed(r.yoy[i])});
 $('labor-implied').textContent=r.implied===null?'—':fmt(r.implied,4)+'%';$('labor-residual').textContent=signed(r.residual,4);
 $('labor-status').textContent=r.status==='missing_current'?t('2025年10月停摆，未采集住户调查。','October 2025 household survey not collected during the shutdown.'):r.status==='not_published'?t('截止取样尚未公布。','Not yet published as of retrieval.'):r.yoy[0]===null?t('当月有值，但去年同月缺失，同比无法计算。','Current observation exists; prior-year month missing, so YoY is unavailable.'):t('真实住户调查月度季调观测。','Published seasonally adjusted household-survey observation.');
 chart('labor-unemployment-chart',[keys[0]],idx);chart('labor-population-chart',keys.slice(1),idx);
}
sel.addEventListener('change',render);$('labor-reset').addEventListener('click',()=>{sel.value=laborRows[latest].month;render()});document.addEventListener('market-language',render);render();
