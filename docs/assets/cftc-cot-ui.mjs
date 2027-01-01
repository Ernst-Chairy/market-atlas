import {codes,categories,dates,series,compare} from './cftc-cot.mjs?v=a00d48816727';
import {translate as t} from './lang.mjs';
const $=id=>document.getElementById(id),NS='http://www.w3.org/2000/svg';
const names=()=>[t('生产/贸易/加工/使用','Producer / merchant / processor / user'),t('掉期交易商','Swap dealers'),t('资金管理机构','Managed money'),t('其他报告者','Other reportables'),t('非报告残差','Nonreportable residual')];
const fmt=x=>x.toLocaleString('en-US'),signed=x=>(x>0?'+':x<0?'−':'')+fmt(Math.abs(x)),pct=x=>(x>0?'+':x<0?'−':'')+Math.abs(x).toFixed(2)+'%',pp=x=>(x>0?'+':x<0?'−':'')+Math.abs(x).toFixed(2)+' pp';
function el(s,tag,a={},text=''){const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(a))n.setAttribute(k,String(v));if(text!=='')n.textContent=text;s.append(n);return n}
function plot(code,category,a,b,share=false){
 const s=$(share?'cot-share-chart':'cot-net-chart'),all=series(code,category);s.replaceChildren();if(!all.length)return;
 const field=share?'share':'net',nums=all.map(r=>r[field]),max=Math.max(share?1:1000,...nums.map(Math.abs));
 const scale=Math.pow(10,Math.floor(Math.log10(max/3))),step=([1,2,2.5,5,10].find(n=>max/(scale*n)<=3)||10)*scale,hi=Math.ceil(max/step)*step,lo=-hi;
 const compact=s.clientWidth<600,W=compact?420:635,L=compact?75:78,R=W-20,T=18,B=193;
 s.setAttribute('viewBox',`0 0 ${W} 230`);
 const x=i=>L+(R-L)*i/(all.length-1),y=n=>B-(B-T)*(n-lo)/(hi-lo),tick=n=>share?n.toFixed(0)+'%':new Intl.NumberFormat('en-US',{notation:'compact',maximumFractionDigits:1}).format(n);
 for(let v=lo;v<=hi+step/10;v+=step){const n=Math.abs(v)<step/100?0:v;el(s,'line',{x1:L,x2:R,y1:y(n),y2:y(n),stroke:n===0?'#e2c7a2':'#48637e',opacity:n===0?.8:.45,'stroke-dasharray':n===0?'4 4':'none'});el(s,'text',{x:L-8,y:y(n)+4,'text-anchor':'end','font-size':compact?15:12,fill:'#dae2ef'},tick(n))}
 let d='',prev=false;all.forEach((r,i)=>{const v=r[field];if(v===null){prev=false;return}d+=(prev?'L':'M')+x(i).toFixed(2)+' '+y(v).toFixed(2)+' ';prev=true});
 const color=share?'#c7ace8':'#b9d9ee';
 el(s,'path',{d,stroke:color,fill:'none','stroke-width':2,'stroke-linejoin':'round','data-series':field});
 all.forEach((r,i)=>{if(i===0||r.date.slice(0,4)!==all[i-1].date.slice(0,4))el(s,'text',{x:x(i),y:B+21,'font-size':compact?14:12,fill:'#dae2ef','text-anchor':i===0?'start':'middle'},r.date.slice(0,4))});
 [b,a].forEach((date,j)=>{const i=all.findIndex(r=>r.date===date);if(i<0)return;
  el(s,'line',{x1:x(i),x2:x(i),y1:T,y2:B,stroke:j?'#f3e1be':'#a5b8d7','stroke-dasharray':'3 4',opacity:.8});
  const r=all[i],n=el(s,'circle',{cx:x(i),cy:y(r[field]),r:j?4.5:3.5,fill:color,stroke:'#11192c','stroke-width':1,'data-marker':j?'A':'B'});
  el(n,'title',{},date+' · '+(share?pct(r.share):signed(r.net)));
 });
}
function cell(tr,txt){const c=document.createElement('td');c.textContent=txt;tr.append(c)}
function reconcile(o){
 return t(`报告多头 ${fmt(o.reportLong)} + 非报告多头 ${fmt(o.positions[4].long)} = ${fmt(o.totalLong)}；报告空头 ${fmt(o.reportShort)} + 非报告空头 ${fmt(o.positions[4].short)} = ${fmt(o.totalShort)}；两边均等于单边未平仓量。报告头寸各侧已含相同的跨期抵消仓位 ${fmt(o.spread)} 手；五类净头寸合计 ${signed(o.netBalance)}。`,`Reportable long ${fmt(o.reportLong)} + nonreportable long ${fmt(o.positions[4].long)} = ${fmt(o.totalLong)}; reportable short ${fmt(o.reportShort)} + nonreportable short ${fmt(o.positions[4].short)} = ${fmt(o.totalShort)}; both equal single-sided open interest. Each reported side already includes ${fmt(o.spread)} spreading contracts. Sum of five category nets: ${signed(o.netBalance)}.`);
}
function render(){
 const code=$('cot-market').value,category=$('cot-category').value,a=$('cot-date-a').value,b=$('cot-date-b').value,r=compare(code,a,b,category);
 if(!r)return;
 $('cot-label').textContent=r.first.label+' · '+code+' · '+r.first.week;
 $('cot-previous-label').textContent=r.second.label+' · '+code+' · '+r.second.week;
 $('cot-date-label-a').textContent=a;$('cot-date-label-b').textContent=b;
 $('cot-oi').textContent=fmt(r.first.oi);$('cot-oi-change').textContent=t('相较 B：','Versus B: ')+signed(r.oiChange);
 $('cot-net').textContent=signed(r.A.net);$('cot-net-change').textContent=t('相较 B：','Versus B: ')+signed(r.netChange);
 $('cot-share').textContent=pct(r.A.share);$('cot-share-change').textContent=t('相较 B：','Versus B: ')+pp(r.shareChange);
 $('cot-reconcile-a').textContent=reconcile(r.first);$('cot-reconcile-b').textContent=reconcile(r.second);
 const body=$('cot-rows');body.replaceChildren();
 r.first.positions.forEach((A,i)=>{
  const B=r.second.positions[i],tr=document.createElement('tr');if(A.category===category)tr.dataset.selected='true';
  const th=document.createElement('th');th.scope='row';th.textContent=names()[i];tr.append(th);
  for(const value of [fmt(A.long),fmt(A.short),A.spread===null?'—':fmt(A.spread),signed(A.net),pct(A.share),signed(B.net),signed(A.net-B.net)])cell(tr,value);
  body.append(tr);
 });
 plot(code,category,a,b);plot(code,category,a,b,true);
}
function controls(reset=false){
 const ds=dates($('cot-market').value);
 for(const [id,defaultValue] of [['cot-date-a',ds.at(-1)],['cot-date-b',ds[0]]]){
  const menu=$(id),old=menu.value;menu.replaceChildren();let year='',group;
  for(const date of ds){if(date.slice(0,4)!==year){year=date.slice(0,4);group=document.createElement('optgroup');group.label=year;menu.append(group)}
   const opt=document.createElement('option');opt.value=date;opt.textContent=date;group.append(opt)}
  menu.value=!reset&&ds.includes(old)?old:defaultValue;
 }
 render();
}
$('cot-market').addEventListener('change',()=>controls());
for(const id of ['cot-category','cot-date-a','cot-date-b'])$(id).addEventListener('change',render);
$('cot-reset').addEventListener('click',()=>{$('cot-market').value=codes[0];$('cot-category').value='managed';controls(true)});
document.addEventListener('market-language',render);
let pending=0;addEventListener('resize',()=>{cancelAnimationFrame(pending);pending=requestAnimationFrame(render)},{passive:true});
controls(true);
