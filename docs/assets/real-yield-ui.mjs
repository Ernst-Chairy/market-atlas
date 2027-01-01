import {maturities,dates,observation,series,compare} from './real-yield.mjs?v=db3f5ba34576';
import {translate as t} from './lang.mjs';
import {bp,pct} from './curves.mjs';
const $=id=>document.getElementById(id),NS='http://www.w3.org/2000/svg';
const keys=['nominal','real','proxy'],colors=['#bdddf7','#c5a8e5','#e8c9a0'];
const labels=()=>[t('名义','Nominal'),t('实际','Real'),t('通胀补偿近似','Inflation compensation proxy')];
const val=(n,key)=>n===null?'—':key==='proxy'?(n/100).toFixed(2)+t(' 个百分点',' pp'):pct(n),diff=n=>n===null?'—':bp(n);
function el(s,tag,attrs={},text=''){const n=document.createElementNS(NS,tag);Object.entries(attrs).forEach(([k,v])=>n.setAttribute(k,String(v)));if(text!=='')n.textContent=text;s.append(n);return n}
function graph(year,a,b){
 const all=series(year),s=$('real-chart');s.replaceChildren();
 const nums=all.flatMap(r=>keys.map(k=>r[k])).filter(v=>v!==null);
 if(!nums.length)return;
 const lo=Math.min(0,Math.floor(Math.min(...nums)/100)*100),hi=Math.max(lo+100,Math.ceil(Math.max(...nums)/100)*100),L=52,R=610,T=21,B=206;
 const x=i=>L+(R-L)*i/(all.length-1),y=n=>B-(B-T)*(n-lo)/(hi-lo);
 for(let v=lo;v<=hi;v+=100){el(s,'line',{x1:L,x2:R,y1:y(v),y2:y(v),stroke:v===0?'#e3c5a0':'#45617e',opacity:v===0?.65:.45,'stroke-dasharray':v===0?'5 4':'none'});el(s,'text',{x:L-7,y:y(v)+4,'text-anchor':'end','font-size':11,fill:'#d0deef'},pct(v))}
 keys.forEach((key,k)=>{
  let d='',prev=false;all.forEach((r,i)=>{const v=r[key];if(v===null){prev=false;return}d+=(prev?'L':'M')+x(i).toFixed(2)+' '+y(v).toFixed(2)+' ';prev=true});
  el(s,'path',{d,stroke:colors[k],fill:'none','stroke-width':1.6,'data-series':key});
 });
 const ticks=all.map((r,i)=>[r.date,i]).filter(([date,i])=>i===0||date.slice(0,4)!==all[i-1]?.date.slice(0,4));
 ticks.forEach(([date,i])=>el(s,'text',{x:x(i),y:B+19,'font-size':11,fill:'#d0deef','text-anchor':i===0?'start':'middle'},date.slice(0,4)));
 [b,a].forEach((date,j)=>{
  const i=all.findIndex(r=>r.date===date);if(i<0)return;
  el(s,'line',{x1:x(i),x2:x(i),y1:T,y2:B,stroke:j?'#f3ede0':'#a7bbdc','stroke-dasharray':'3 4',opacity:.9});
  keys.forEach((key,k)=>{if(all[i][key]===null)return;const c=el(s,'circle',{cx:x(i),cy:y(all[i][key]),r:j?4:3,fill:colors[k],stroke:'#101a36','stroke-width':1});el(c,'title',{},date+' · '+labels()[k]+': '+val(all[i][key],key))});
 });
}
function cell(tr,value){const c=document.createElement('td');c.textContent=value;tr.append(c)}
function render(){
 const a=$('real-date-a').value,b=$('real-date-b').value,year=Number($('real-tenor').value),r=compare(a,b,year);
 if(!r)return;
 $('real-observation-date').textContent=a;
 keys.forEach(k=>{$('real-'+k).textContent=val(r.first[k],k);$('real-'+k+'-delta').textContent=t('相较 B：','Versus B: ')+diff(r.delta[k])});
 $('real-reference-date').textContent=b;
 const body=$('real-rows');body.replaceChildren();
 maturities.forEach(m=>{const o=observation(a,m),tr=document.createElement('tr');if(m===year)tr.dataset.selected='true';
  const th=document.createElement('th');th.scope='row';th.textContent=t(m+'年',m+'Y');tr.append(th);
  keys.forEach(k=>cell(tr,o?val(o[k],k):'—'));body.append(tr)
 });
 graph(year,a,b);
}
for(const [id,initial] of [['real-date-a',dates.at(-1)],['real-date-b',dates[0]]]){
 const menu=$(id);let year='',group;
 dates.forEach(date=>{if(date.slice(0,4)!==year){year=date.slice(0,4);group=document.createElement('optgroup');group.label=year;menu.append(group)}
  const opt=document.createElement('option');opt.value=date;opt.textContent=date;group.append(opt)});
 menu.value=initial;menu.addEventListener('change',render);
}
$('real-tenor').addEventListener('change',render);
$('real-reset').addEventListener('click',()=>{$('real-date-a').value=dates.at(-1);$('real-date-b').value=dates[0];$('real-tenor').value='10';render()});
document.addEventListener('market-language',render);render();
