import {groups,quarters,series,observation,compare,reconciliation} from './fed-etf.mjs?v=3f0734e07140';
import {translate as t} from './lang.mjs';
const $=id=>document.getElementById(id),NS='http://www.w3.org/2000/svg';
const colors=['#bddcf0','#83bcbd','#a49bd4','#e3c39a','#daa5b7','#8ca9dc'];
const labels=()=>({
 total:t('金融资产总额','Total financial assets'),debt:t('债务证券小计（不重复加总）','Debt securities subtotal (not additive)'),treasury:t('美国国债','Treasury securities'),municipal:t('市政债券','Municipal securities'),corporate_bonds:t('公司及外国债券','Corporate and foreign bonds'),money_market:t('货币市场基金份额','Money market fund shares'),equities:t('公司股票','Corporate equities'),miscellaneous:t('其他资产','Miscellaneous assets'),domestic_equity:t('国内股票基金','Domestic equity funds'),world_equity:t('全球股票基金','World equity funds'),commodity:t('商品基金','Commodity funds'),hybrid:t('混合基金','Hybrid funds'),taxable_bond:t('应税债券基金','Taxable bond funds'),municipal_bond:t('市政债券基金','Municipal bond funds')
});
const bn=n=>n===null?'—':(n/1000).toLocaleString('en-US',{minimumFractionDigits:3,maximumFractionDigits:3});
const signed=n=>n===null?'—':(n>0?'+':n<0?'−':'')+bn(Math.abs(n));
const pct=n=>n===null?'—':n.toFixed(2)+'%';
const mfmt=n=>(n>0?'+':n<0?'−':'')+Math.abs(n).toLocaleString('en-US');
function el(s,tag,a={},text=''){const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(a))n.setAttribute(k,String(v));if(text!=='')n.textContent=text;s.append(n);return n}
function plot(key,window,a,b,metric){
 const s=$('etf-'+metric+'-chart'),rows=series(key,window);s.replaceChildren();if(!rows.length)return;
 const nums=rows.map(r=>r[metric]/1000),range=Math.max(1,Math.max(...nums)-Math.min(0,...nums)),base=10**Math.floor(Math.log10(range/4)),step=([1,2,2.5,5,10].find(v=>range/(v*base)<=5)||10)*base;
 const lo=Math.floor(Math.min(0,...nums)/step)*step,hi=Math.max(lo+step,Math.ceil(Math.max(0,...nums)/step)*step);
 const compact=s.clientWidth<600,W=compact?420:635,L=compact?66:72,R=W-19,T=16,B=metric==='stock'?190:150;
 s.setAttribute('viewBox',`0 0 ${W} ${B+38}`);const span=(R-L)/(rows.length-1),x=i=>L+span*i,y=v=>B-(B-T)*(v-lo)/(hi-lo);
 const tick=v=>new Intl.NumberFormat('en-US',{maximumFractionDigits:1,notation:'compact'}).format(v);
 for(let v=lo;v<=hi+step*.1;v+=step){const n=Math.abs(v)<step/100?0:v;el(s,'line',{x1:L,x2:R,y1:y(n),y2:y(n),stroke:n===0?'#d9c09a':'#45617f',opacity:n===0?.7:.4,'stroke-dasharray':n===0?'4 4':'none'});el(s,'text',{x:L-7,y:y(n)+4,'text-anchor':'end','font-size':compact?15:12,fill:'#dae3ef'},tick(n))}
 const color=metric==='stock'?'#badbf1':metric==='nsa'?'#86c9b6':'#e4bd92';
 if(metric==='stock'){
  const d=nums.map((n,i)=>(i?'L':'M')+x(i).toFixed(2)+' '+y(n).toFixed(2)).join(' ');
  el(s,'path',{d,stroke:color,fill:'none','stroke-width':2.4,'stroke-linejoin':'round','data-series':metric});
 }else{
  nums.forEach((n,i)=>{const w=Math.min(18,Math.max(2.5,span*.72));const rect=el(s,'rect',{x:x(i)-w/2,y:Math.min(y(0),y(n)),width:w,height:Math.abs(y(n)-y(0)),fill:n<0?'#e0a0ad':color,opacity:.86,'data-quarter':rows[i].quarter});el(rect,'title',{},rows[i].quarter+' · '+bn(rows[i][metric])+' USD bn')});
 }
 rows.forEach((r,i)=>{const yr=Number(r.quarter.slice(0,4));if(i===0||(r.quarter.endsWith('Q1')&&(window==='recent'||yr%3===0)))el(s,'text',{x:x(i),y:B+23,'text-anchor':i===0?'start':'middle','font-size':compact?15:12,fill:'#dae3ef'},String(yr))});
 [b,a].forEach((q,j)=>{const i=rows.findIndex(r=>r.quarter===q);if(i<0)return;
  el(s,'line',{x1:x(i),x2:x(i),y1:T,y2:B,stroke:j?'#f7e5c7':'#a5b9d7','stroke-dasharray':'3 4',opacity:.87});
  const dot=el(s,'circle',{cx:x(i),cy:y(nums[i]),r:j?4.5:3,fill:color,stroke:'#141d32','stroke-width':1,'data-marker':j?'A':'B'});el(dot,'title',{},q+' · '+bn(rows[i][metric])+' USD bn');
 });
}
function cell(tr,txt){const c=document.createElement('td');c.textContent=txt;tr.append(c)}
function composition(q,group){
 const bar=$('etf-composition'),legend=$('etf-composition-legend'),n=labels();bar.replaceChildren();legend.replaceChildren();
 groups[group].forEach((k,i)=>{
  const o=observation(q,k),seg=document.createElement('span');seg.className='etf-segment';seg.style.setProperty('--segment',colors[i]);seg.style.flexBasis=Math.max(0,o.share)+'%';seg.title=n[k]+': '+pct(o.share);bar.append(seg);
  const li=document.createElement('li'),dot=document.createElement('i');dot.style.background=colors[i];li.append(dot,document.createTextNode(n[k]+' · '+pct(o.share)));legend.append(li);
 });
}
function residualNote(a,group){
 const r=reconciliation(a,group);
 if(group==='assets')return t('非重叠资产工具组：三种口径总额均与分项精确调和；债务证券小计不参与重复加总。','Nonoverlapping asset instruments reconcile exactly to totals in all three measures. The debt subtotal is excluded from the component sum.');
 return t(`投资目标备忘分类：A季总额减分项合计，存量 ${mfmt(r.stock)}、非季调交易 ${mfmt(r.nsa)}、季调年率 ${mfmt(r.saar)} 百万美元。前两类为发布精度内的舍入差，SAAR分项目标分类不可加总；不将差异视为资金流、估值或遗漏资产。`,`Investment-objective memo: A total minus sum of displayed categories is ${mfmt(r.stock)} stock, ${mfmt(r.nsa)} NSA transactions, and ${mfmt(r.saar)} SAAR, USD millions. The first two are within published rounding; SAAR objective categories are not additive. The difference is not a flow, valuation or missing asset.`);
}
function render(){
 const a=$('etf-date-a').value,b=$('etf-date-b').value,key=$('etf-series').value,group=$('etf-group').value,window=$('etf-window').value,r=compare(a,b,key);
 if(!r)return;
 $('etf-observation-date').textContent=a;$('etf-reference-date').textContent=b;
 $('etf-stock').textContent=bn(r.A.stock);$('etf-stock-delta').textContent=t('余额变动 A−B：','Balance change A−B: ')+signed(r.delta.stock);
 $('etf-share').textContent=pct(r.A.share);
 $('etf-nsa').textContent=signed(r.A.nsa);$('etf-nsa-delta').textContent=t('交易额差 A−B：','Transaction difference A−B: ')+signed(r.delta.nsa);
 $('etf-saar').textContent=signed(r.A.saar);$('etf-saar-delta').textContent=t('年率差 A−B：','Annual-rate difference A−B: ')+signed(r.delta.saar);
 $('etf-reconciliation').textContent=residualNote(a,group);
 const tbody=$('etf-rows');tbody.replaceChildren();const n=labels();
 const keys=group==='assets'?['total','debt',...groups.assets]:['total',...groups.objectives];
 for(const k of keys){
  const o=compare(a,b,k),tr=document.createElement('tr');if(k===key)tr.dataset.selected='true';if(k==='debt')tr.dataset.subtotal='true';
  const th=document.createElement('th');th.scope='row';th.textContent=n[k];tr.append(th);
  for(const v of [bn(o.A.stock),bn(o.B.stock),pct(o.A.share),signed(o.A.nsa),signed(o.B.nsa),signed(o.A.saar),signed(o.B.saar)])cell(tr,v);
  tbody.append(tr);
 }
 composition(a,group);
 for(const m of ['stock','nsa','saar'])plot(key,window,a,b,m);
}
function datesMenu(reset=false){
 const qs=quarters.filter(q=>$('etf-window').value==='full'||q>='2022:Q1');
 for(const [id,def] of [['etf-date-a',qs.at(-1)],['etf-date-b',qs[0]]]){
  const menu=$(id),prev=menu.value;menu.replaceChildren();
  for(const q of qs){const opt=document.createElement('option');opt.value=q;opt.textContent=q;menu.append(opt)}menu.value=!reset&&qs.includes(prev)?prev:def;
 }
}
function seriesMenu(reset=false){
 const menu=$('etf-series'),prev=menu.value,group=$('etf-group').value,n=labels();
 const keys=group==='assets'?['total','debt',...groups.assets]:['total',...groups.objectives];
 menu.replaceChildren();for(const k of keys){const opt=document.createElement('option');opt.value=k;opt.textContent=n[k];menu.append(opt)}
 menu.value=!reset&&keys.includes(prev)?prev:'total';
}
$('etf-window').addEventListener('change',()=>{datesMenu(true);render()});
$('etf-group').addEventListener('change',()=>{seriesMenu();render()});
for(const id of ['etf-series','etf-date-a','etf-date-b'])$(id).addEventListener('change',render);
$('etf-reset').addEventListener('click',()=>{$('etf-group').value='assets';$('etf-window').value='recent';datesMenu(true);seriesMenu(true);render()});
document.addEventListener('market-language',()=>{seriesMenu();render()});
let pending=0;addEventListener('resize',()=>{cancelAnimationFrame(pending);pending=requestAnimationFrame(render)},{passive:true});
datesMenu(true);seriesMenu(true);render();
