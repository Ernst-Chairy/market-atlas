import {history,observe,amounts,segments,usd,signed} from './treasury-interest.mjs?v=df3dc3323a45';
import {translate as t} from './lang.mjs';
const $=id=>document.getElementById(id),month=$('interest-month'),mode=$('interest-mode'),chart=$('interest-chart'),ns='http://www.w3.org/2000/svg';
const keys=['public','gas','total'],colors=['#b7d7e9','#d9ad80','#e9e2d6'];
history.forEach((r,i)=>{const o=document.createElement('option');o.value=String(i);o.textContent=r[0];month.append(o)});
const draw=(tag,attrs={},txt='')=>{const e=document.createElementNS(ns,tag);Object.entries(attrs).forEach(([k,v])=>e.setAttribute(k,String(v)));e.textContent=txt;chart.append(e);return e};
const steps=(lo,hi)=>{const raw=(hi-lo)/5,exp=10**Math.floor(Math.log10(raw||1));return ([1,2,5,10].find(n=>n*exp>=raw)||10)*exp};
function render(){
 const i=Number(month.value),m=mode.value,v=observe(i,m);if(!v)return;
 keys.forEach((k,j)=>{$('interest-current-'+k).textContent=usd(v.current[j]);$('interest-prior-'+k).textContent=usd(v.previous[j]);$('interest-delta-'+k).textContent=signed(v.change[j])});
 $('interest-period').textContent=v.priorDate+' → '+v.date+(m==='fytd'?' · FY '+v.priorFy+' → '+v.fy:'');
 $('interest-label').textContent=m==='fytd'?t('财政年度累计 · 同财政月份同比','Fiscal-year-to-date · same fiscal month YoY'):t('当月费用 · 同月去年对比','Monthly expense · same month prior year');
 $('interest-caption').textContent=(m==='fytd'?t('财政年度累计费用 · 十月重新累计','Fiscal-year-to-date expense · resets in October'):t('月度费用 · 原始美元按十亿美元显示','Monthly expense · USD billions'))+(m==='fytd'?' · '+t('十亿美元','USD billions'):'');
 chart.replaceChildren();
 const values=history.map(r=>amounts(r,m).map(v=>Number(v)/1e11)),flat=values.flat();
 let lo=Math.min(0,...flat),hi=Math.max(0,...flat),step=steps(lo,hi);
 lo=Math.floor(lo/step)*step;hi=Math.ceil(hi/step)*step;
 const last=history.length-1,x=n=>66+615*n/last,y=n=>205-181*(n-lo)/(hi-lo);
 for(let n=lo;n<=hi;n+=step){draw('line',{x1:66,x2:681,y1:y(n),y2:y(n),stroke:n===0?'#c2d6e2':'#9db5c34d'});draw('text',{x:58,y:y(n)+4,'text-anchor':'end',fill:'#dce5ef','font-size':12},String(n))}
 for(let n=0;n<history.length;n++){if(n===0||history[n][0].slice(5,7)==='01')draw('text',{x:x(n),y:229,'text-anchor':n===0?'start':'middle',fill:'#dde4ef','font-size':12},history[n][0].slice(0,4))}
 draw('line',{x1:x(i),x2:x(i),y1:24,y2:205,stroke:'#e1ceb1','stroke-dasharray':'3 4'});
 const labels=[t('公共发行证券','Public issues'),t('政府账户系列','Government account series'),t('两类合计','Combined')];
 for(let k=0;k<3;k++){
  for(const group of segments(m)){const d=group.map((n,j)=>(j?'L':'M')+x(n).toFixed(2)+' '+y(values[n][k]).toFixed(2)).join(' ');draw('path',{d,fill:'none',stroke:colors[k],'stroke-width':2,'data-series':k})}
  const c=draw('circle',{cx:x(i),cy:y(values[i][k]),r:3.8,fill:colors[k]});
  const tip=document.createElementNS(ns,'title');tip.textContent=history[i][0]+' · '+labels[k]+': $'+usd(v.current[k]);c.append(tip);
 }
}
function reset(){month.value=String(history.length-1);mode.value='month';render()}
month.addEventListener('change',render);mode.addEventListener('change',render);
$('interest-reset').addEventListener('click',reset);
document.addEventListener('market-language',render);reset();
