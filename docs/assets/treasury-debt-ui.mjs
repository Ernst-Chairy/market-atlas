import {debtRows,compare,cents,usd,debtBillions,debtComposition} from './treasury-debt.mjs?v=24bc0cbec9da';
import {translate as t} from './lang.mjs';
const $=id=>document.getElementById(id), a=$('debt-a'),b=$('debt-b'),s=$('debt-chart'),units=$('debt-unit'),ns='http://www.w3.org/2000/svg';
for(const sel of [a,b])debtRows.forEach((r,i)=>{const o=document.createElement('option');o.value=String(i);o.textContent=r[0];sel.append(o)});
const last=debtRows.length-1,colors=['#b7d7e9','#d9ad80','#ebe2cc'],keys=['public','intra','total'];
const signed=(v,format=usd)=>v>0n?'+'+format(v):format(v);
const signedShare=v=>(v>0?'+':v<0?'−':'')+Math.abs(v).toFixed(4)+' pp';
const smallChart=matchMedia('(max-width:680px)');
function svg(tag,attrs={},txt=''){const e=document.createElementNS(ns,tag);Object.entries(attrs).forEach(([k,v])=>e.setAttribute(k,String(v)));e.textContent=txt;s.append(e);return e}
function render(){
 const i=Number(a.value),j=Number(b.value),v=compare(i,j);
 if(!v)return;
 const c=debtComposition(v),format=units.value==='bn'?debtBillions:usd;
 keys.forEach((k,n)=>{
  for(const [col,value] of [['a',v.A[n]],['b',v.B[n]],['d',v.change[n]]]){
   const e=$('debt-'+col+'-'+k),f=col==='d'?signed:(v,format)=>format(v);
   e.textContent=f(value,format);
   e.title=f(value,usd)+' USD';
  }
  const bridge=$('debt-bridge-'+k),fill=bridge.parentElement.querySelector('.debt-bridge-fill');
  bridge.textContent=signed(v.change[n],debtBillions);
  bridge.title=signed(v.change[n])+' USD';
  fill.dataset.direction=v.change[n]<0n?'negative':v.change[n]>0n?'positive':'zero';
  fill.style.setProperty('--extent',c.extents[n]+'%');
 });
 $('debt-share-a').textContent=c.shares[0].toFixed(4)+'%';
 $('debt-share').textContent=c.shares[1].toFixed(4)+'%';
 $('debt-share-change').textContent=signedShare(c.shareChange);
 $('debt-residual').textContent=usd(c.residual)+' USD';
 $('debt-period').textContent=v.dateA+' → '+v.dateB;
 $('debt-axis-neg').textContent=signed(-c.max,debtBillions);
 $('debt-axis-pos').textContent=signed(c.max,debtBillions);
 $('debt-unit-head').textContent=units.value==='bn'?t('十亿美元','USD bn'):t('美元','USD');
 const table=document.querySelector('#treasury-debt-study .debt-table');
 table.setAttribute('aria-label',units.value==='bn'?t('十亿美元余额比较表','Balance comparison in USD billions'):t('精确美元余额比较表','Exact dollar balance comparison'));
 s.replaceChildren();
 const width=smallChart.matches?360:720,height=242,left=40,right=width-25;
 s.setAttribute('viewBox','0 0 '+width+' '+height);
 const dates=debtRows.map(r=>Date.parse(r[0])),span=dates[last]-dates[0];
 const x=n=>left+(right-left)*(dates[n]-dates[0])/span,y=n=>202-180*n/50;
 for(let n=0;n<=50;n+=10){svg('line',{x1:left,x2:right,y1:y(n),y2:y(n),stroke:'#b7d9e044'});svg('text',{x:left-6,y:y(n)+4,'text-anchor':'end',fill:'#dde4ef','font-size':12},String(n))}
 debtRows.forEach((r,k)=>{
  const year=r[0].slice(0,4);
  if(k===0||year!==debtRows[k-1][0].slice(0,4)){
   if(!smallChart.matches||['2022','2024','2026'].includes(year))svg('text',{x:x(k),y:225,'text-anchor':k===0?'start':'middle',fill:'#dde4ef','font-size':12},year)
  }
 });
 for(const index of new Set([i,j]))svg('line',{x1:x(index),x2:x(index),y1:22,y2:202,stroke:'#e1ceb1','stroke-dasharray':'3 4','data-selected-date':debtRows[index][0]});
 const labels=[t('公众持有','Held by public'),t('政府内部持有','Intragovernmental'),t('合计','Total')];
 for(let k=0;k<3;k++){
  const val=r=>Number(cents(r[k+1]))/1e14;
  const d=debtRows.map((r,n)=>(n?'L':'M')+x(n).toFixed(2)+' '+y(val(r)).toFixed(2)).join(' ');
  svg('path',{d,fill:'none',stroke:colors[k],'stroke-width':2,'stroke-dasharray':['none','5 3','2 2'][k],'data-series':k});
  for(const n of new Set([i,j])){
   const isB=n===j;
   const c=svg('circle',{cx:x(n),cy:y(val(debtRows[n])),r:4,fill:isB?colors[k]:'#13253d',stroke:colors[k],'stroke-width':1.5,'data-period':isB?'B':'A'});
   const tip=document.createElementNS(ns,'title');tip.textContent=debtRows[n][0]+' · '+labels[k]+': $'+debtRows[n][k+1];c.append(tip)
  }
 }
}
function reset(){a.value=String(last-1);b.value=String(last);render()}
a.addEventListener('change',render);b.addEventListener('change',render);units.addEventListener('change',render);
$('debt-reset').addEventListener('click',reset);
$('debt-all').addEventListener('click',()=>{a.value='0';b.value=String(last);render()});
smallChart.addEventListener('change',render);
document.addEventListener('market-language',render);
document.querySelector('#treasury-debt-study .debt-controls').hidden=false;
document.querySelector('#treasury-debt-study .debt-unit-control').hidden=false;
document.querySelector('#treasury-debt-study .debt-history').hidden=false;
reset();
