import {debtRows,compare,cents,usd} from './treasury-debt.mjs?v=02f8fad06a43';
import {translate as t} from './lang.mjs';
const $=id=>document.getElementById(id), a=$('debt-a'),b=$('debt-b'),s=$('debt-chart'),ns='http://www.w3.org/2000/svg';
for(const sel of [a,b])debtRows.forEach((r,i)=>{const o=document.createElement('option');o.value=String(i);o.textContent=r[0];sel.append(o)});
const last=debtRows.length-1, colors=['#b7d7e9','#d9ad80','#ebe2cc'];
const signed=v=>v>0n?'+'+usd(v):usd(v);
function svg(tag,attrs={},txt=''){const e=document.createElementNS(ns,tag);Object.entries(attrs).forEach(([k,v])=>e.setAttribute(k,String(v)));e.textContent=txt;s.append(e);return e}
function render(){
 const i=Number(a.value),j=Number(b.value),v=compare(i,j);
 if(!v)return;
 ['public','intra','total'].forEach((k,n)=>{$('debt-a-'+k).textContent=usd(v.A[n]);$('debt-b-'+k).textContent=usd(v.B[n]);$('debt-d-'+k).textContent=signed(v.change[n])});
 $('debt-share').textContent=v.publicShare.toFixed(2)+'%';
 $('debt-period').textContent=v.dateA+' → '+v.dateB;
 s.replaceChildren();const x=n=>63+600*n/last,y=n=>202-180*n/50;
 for(let n=0;n<=50;n+=10){svg('line',{x1:63,x2:663,y1:y(n),y2:y(n),stroke:'#9db5c34d'});svg('text',{x:54,y:y(n)+4,'text-anchor':'end',fill:'#dde4ef','font-size':12},String(n))}
 debtRows.forEach((r,k)=>{if(k===0||r[0].slice(0,4)!==debtRows[k-1][0].slice(0,4))svg('text',{x:x(k),y:225,'text-anchor':k===0?'start':'middle',fill:'#dde4ef','font-size':12},r[0].slice(0,4))});
 for(const index of [i,j])svg('line',{x1:x(index),x2:x(index),y1:22,y2:202,stroke:'#e1ceb1','stroke-dasharray':'3 4'});
 const labels=[t('公众持有','Held by public'),t('政府内部持有','Intragovernmental'),t('合计','Total')];
 for(let k=0;k<3;k++){const val=r=>Number(cents(r[k+1]))/1e14;const d=debtRows.map((r,n)=>(n?'L':'M')+x(n).toFixed(2)+' '+y(val(r)).toFixed(2)).join(' ');svg('path',{d,fill:'none',stroke:colors[k],'stroke-width':2,'data-series':k});for(const n of [i,j]){const c=svg('circle',{cx:x(n),cy:y(val(debtRows[n])),r:3.5,fill:colors[k]});const tip=document.createElementNS(ns,'title');tip.textContent=debtRows[n][0]+' · '+labels[k]+': $'+debtRows[n][k+1];c.append(tip)}}
}
function reset(){a.value=String(last-1);b.value=String(last);render()}
a.addEventListener('change',render);b.addEventListener('change',render);
$('debt-reset').addEventListener('click',reset);
$('debt-all').addEventListener('click',()=>{a.value='0';b.value=String(last);render()});
document.addEventListener('market-language',render);reset();
