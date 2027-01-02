import {history,values,observe,format,signed} from './census-trade.mjs?v=04cd2223ca48';
import {translate as t} from './lang.mjs';
const $=id=>document.getElementById(id),month=$('trade-month'),mode=$('trade-mode'),chart=$('trade-chart'),ns='http://www.w3.org/2000/svg';
history.forEach((row,i)=>{const o=document.createElement('option');o.value=String(i);o.textContent=row[0];month.append(o)});
const draw=(tag,attrs={},txt='')=>{const el=document.createElementNS(ns,tag);Object.entries(attrs).forEach(([k,v])=>el.setAttribute(k,String(v)));el.textContent=txt;chart.append(el);return el};
function render(){
 const i=Number(month.value),m=mode.value,v=observe(i,m);if(!v)return;
 for(const [j,k] of ['total','goods','services'].entries()){
  for(const [field,fn] of [['current',format],['previous',format],['prior',format],['mom',signed],['delta',signed],['rolling',format]]){
   $('trade-'+field+'-'+k).textContent=fn(v[field]?.[j]??null);
  }
 }
 $('trade-rounding').textContent=format(v.rounding);
 $('trade-delta-rounding').textContent=signed(v.deltaRounding);
 $('trade-mom-rounding').textContent=signed(v.momRounding);
 $('trade-state').textContent=v.current?t('已公布观测 · '+v.date,'Published observation · '+v.date):t('尚未公布 · '+v.date+'；不计算变化或滚动值','Unpublished · '+v.date+'; no changes or rolling value');
 const title={balance:t('贸易差额','Trade balance'),exports:t('出口','Exports'),imports:t('进口','Imports')}[m];
 $('trade-caption').textContent=title+' · '+t('十亿美元 · 2026年11、12月未公布，折线留空','USD billions · Nov and Dec 2026 unpublished; chart gaps');
 chart.replaceChildren();
 const vals=history.map(r=>values(r,m)?.map(x=>x/1000)??null),flat=vals.filter(Boolean).flat();
 let low=Math.min(0,...flat),high=Math.max(0,...flat);
 const raw=(high-low)/5,exp=10**Math.floor(Math.log10(raw||1)),step=([1,2,5,10].find(x=>x*exp>=raw)||10)*exp;
 low=Math.floor(low/step)*step;high=Math.ceil(high/step)*step;
 const x=n=>67+611*n/(history.length-1),y=n=>208-180*(n-low)/(high-low);
 for(let n=low;n<=high;n+=step){draw('line',{x1:67,x2:678,y1:y(n),y2:y(n),stroke:n===0?'#e0cfbb':'#a7b7cd45'});draw('text',{x:59,y:y(n)+4,'text-anchor':'end',fill:'#dce5ef','font-size':12},String(n))}
 history.forEach((r,n)=>{if(r[0].endsWith('-01'))draw('text',{x:x(n),y:232,'text-anchor':n?'middle':'start','font-size':12,fill:'#dce5ef'},r[0].slice(0,4))});
 draw('line',{x1:x(i),x2:x(i),y1:28,y2:208,stroke:'#e3caa6','stroke-dasharray':'4 4'});
 const colors=['#e6dfd5','#dfb28b','#a8cfe7'];
 for(let k=0;k<3;k++){
  let path='',running=false;
  vals.forEach((r,n)=>{if(!r){running=false;return}path+=(running?'L':'M')+x(n).toFixed(2)+' '+y(r[k]).toFixed(2)+' ';running=true});
  draw('path',{d:path.trim(),fill:'none',stroke:colors[k],'stroke-width':2,'data-series':k});
  if(v.current){const c=draw('circle',{cx:x(i),cy:y(v.current[k]/1000),r:4,fill:colors[k]});const tip=document.createElementNS(ns,'title');tip.textContent=v.date+' · '+format(v.current[k])+' USD mn';c.append(tip)}
 }
}
function reset(){month.value='57';mode.value='balance';render();}
month.addEventListener('change',render);mode.addEventListener('change',render);$('trade-reset').addEventListener('click',reset);document.addEventListener('market-language',render);reset();
