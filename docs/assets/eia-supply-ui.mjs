import {supplyRows,observation,series} from './eia-supply.mjs?v=fce0fc45ba59';
import {translate as t} from './lang.mjs';
const $=id=>document.getElementById(id),select=$('supply-week'),mode=$('supply-mode'),volume=$('supply-volume-series'),ns='http://www.w3.org/2000/svg';
const cols=['production','netImports','refinerInput','utilization'],colors=['#b4d8eb','#e2bb91','#bbacd9','#8bc9ba'];
const fmt=(n,d=0)=>n===null?'—':n.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const signed=n=>n===null?'—':n>0?'+'+fmt(n):n<0?'−'+fmt(-n):'0';
function svg(s,tag,attrs={},txt=''){const e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));e.textContent=txt;s.append(e);return e}
supplyRows.forEach((r,i)=>{const o=document.createElement('option');o.value=String(i);o.textContent=r[0];select.append(o)});select.value=String(supplyRows.length-1);
function chart(id,fields,labels,step){
 const s=$(id);s.replaceChildren();const all=fields.map(k=>series(mode.value,k)),values=all.flat().filter(v=>v!==null);if(!values.length)return;
 const isUtil=fields[0]==='utilization',lo=Math.floor((isUtil?Math.min(...values):Math.min(0,...values))/step)*step,hi=Math.max(lo+step,Math.ceil(Math.max(...values)/step)*step);
 const W=Math.max(240,Math.round(s.getBoundingClientRect().width)),H=(innerWidth>960||W>=600)?350:304,L=isUtil?49:56,R=W-14,T=35,B=H-36;
 s.setAttribute('viewBox',`0 0 ${W} ${H}`);
 const x=i=>L+(R-L)*i/(supplyRows.length-1),y=n=>B-(B-T)*(n-lo)/(hi-lo),idx=Number(select.value);
 for(let i=lo;i<=hi;i+=step){svg(s,'line',{x1:L,x2:R,y1:y(i),y2:y(i),stroke:i===0?'#e0c7a1':'#718ca7','stroke-dasharray':i===0?'none':'2 4',opacity:i===0?.85:.4});svg(s,'text',{x:L-6,y:y(i)+4,'text-anchor':'end',fill:'#dbe4ef','font-size':11.5},fmt(i)+(isUtil?'%':''))}
 const ticks=W<450?[0,supplyRows.length-1]:[0,Math.floor((supplyRows.length-1)/2),supplyRows.length-1];ticks.forEach((i,j)=>svg(s,'text',{x:x(i),y:B+20,fill:'#dbe4ef','font-size':12,'text-anchor':j===0?'start':j===ticks.length-1?'end':'middle'},supplyRows[i][0]));
 svg(s,'line',{x1:x(idx),x2:x(idx),y1:T,y2:B,stroke:'#eadac5','stroke-dasharray':'4 3'});
 svg(s,'text',{x:Math.max(L+37,Math.min(R-37,x(idx))),y:21,'text-anchor':'middle',fill:'#e9d6b4','font-size':11.5},supplyRows[idx][0]);
 fields.forEach((k,j)=>{let d='',prev=false;all[j].forEach((v,i)=>{if(v===null){prev=false;return}d+=(prev?'L':'M')+x(i).toFixed(2)+' '+y(v).toFixed(2)+' ';prev=true});const ci=cols.indexOf(k),col=colors[ci];svg(s,'path',{d,fill:'none',stroke:col,'stroke-width':2,'stroke-dasharray':['','8 3','2 4',''][ci],'data-series':k});const v=all[j][idx];if(v!==null){const circle=svg(s,'circle',{cx:x(idx),cy:y(v),r:4,fill:col,stroke:'#172541','stroke-width':1,'data-marker':k});svg(circle,'title',{},supplyRows[idx][0]+' · '+labels[j]+': '+fmt(v,mode.value==='avg4'?(isUtil?3:2):isUtil?1:0)+(isUtil?'%':' '+t('千桶/日','kb/d'))) }});
}
function balance(r){
 const root=$('supply-balance');root.replaceChildren();
 const partialSupply=r.production+r.netImports,max=Math.max(r.production,partialSupply,r.refinerInput,1);
 root.dataset.scale=String(max);
 const axis=document.createElement('div');axis.className='supply-balance-axis';const left=document.createElement('span'),right=document.createElement('span');left.textContent='0';right.textContent=fmt(max)+' '+t('千桶/日','kb/d');axis.append(left,right);root.append(axis);
 for(const [key,label,v,color] of [['production',t('国内原油生产','Domestic crude production'),r.production,'#b4d8eb'],['partial',t('生产＋净进口（仅两项）','Production + net imports (two terms only)'),partialSupply,'#e2bb91'],['input',t('炼厂原油投入','Refiner crude input'),r.refinerInput,'#bbacd9']]){
  const row=document.createElement('div');row.className='supply-balance-row';row.dataset.measure=key;
  const name=document.createElement('span');name.textContent=label;const val=document.createElement('output');val.textContent=fmt(v);const track=document.createElement('span');track.className='supply-balance-track';track.setAttribute('aria-hidden','true');const fill=document.createElement('i');fill.style.width=(100*v/max)+'%';fill.style.background=color;track.append(fill);row.append(name,val,track);root.append(row);
 }
 const note=document.createElement('p');note.className='supply-balance-note';note.textContent=t('净进口（可为负）：','Net imports (may be negative): ')+signed(r.netImports)+' '+t('千桶/日','kb/d')+' · '+t('两项之和减炼厂原油投入＝下列不完整差值。','The two-term sum less refinery crude input equals the partial gap below.');root.append(note);
}
function render(){
 const index=Number(select.value),r=observation(index);if(!r)return;
 $('eia-supply-study').dataset.chartMode=mode.value;
 $('supply-prev').disabled=index===0;$('supply-next').disabled=index===supplyRows.length-1;
 $('supply-observation-status').textContent=r.date+' · '+(index+1)+' / '+supplyRows.length+' · '+(mode.value==='week'?t('公布周值','Weekly reported'):r.average4?t('四周算术均值','Four-week arithmetic mean'):t('不足四个公布周，图中对应值留空','Fewer than four reported weeks; selected chart values are absent'));
 cols.forEach(k=>{$('supply-'+k).textContent=fmt(r[k],k==='utilization'?1:0)+(k==='utilization'?'%':'');const avg=r.average4?.[k]??null;$('supply-avg-'+k).textContent=avg===null?'—':fmt(avg,k==='utilization'?3:2)+(k==='utilization'?'%':'')});
 $('supply-partial').textContent=signed(r.partialGap);$('supply-stock').textContent=signed(r.totalStockChange);balance(r);
 const display=volume.value==='all'?cols.slice(0,3):[volume.value],names={production:t('生产','Production'),netImports:t('净进口','Net imports'),refinerInput:t('炼厂原油投入','Refiner input')};
 document.querySelectorAll('#eia-supply-study [data-supply-series]').forEach(e=>e.hidden=!display.includes(e.dataset.supplySeries));
 chart('supply-volume-chart',display,display.map(k=>names[k]),volume.value==='netImports'?1000:5000);
 chart('supply-util-chart',['utilization'],[t('炼厂产能利用率','Refinery utilization')],10);
}
select.addEventListener('change',render);mode.addEventListener('change',render);volume.addEventListener('change',render);
 $('supply-prev').addEventListener('click',()=>{select.value=String(Math.max(0,Number(select.value)-1));render()});$('supply-next').addEventListener('click',()=>{select.value=String(Math.min(supplyRows.length-1,Number(select.value)+1));render()});
$('supply-reset').addEventListener('click',()=>{select.value=String(supplyRows.length-1);mode.value='week';volume.value='all';render()});
document.addEventListener('market-language',render);render();

let redraw,lastWidth=0;new ResizeObserver(([entry])=>{const w=entry.contentRect.width;if(w===lastWidth)return;lastWidth=w;clearTimeout(redraw);redraw=setTimeout(render,70)}).observe($('eia-supply-study'));
