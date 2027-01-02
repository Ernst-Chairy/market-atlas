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
 const W=Math.max(240,Math.round(s.getBoundingClientRect().width)),compact=W<600,L=compact?57:70,R=W-12,T=36,B=metric==='stock'?(compact?225:270):(compact?195:210);
 s.setAttribute('viewBox',`0 0 ${W} ${B+36}`);const span=(R-L)/(rows.length-(metric==='stock'?1:0)),x=i=>L+span*(i+(metric==='stock'?0:.5)),y=v=>B-(B-T)*(v-lo)/(hi-lo);
 const tick=v=>new Intl.NumberFormat('en-US',{maximumFractionDigits:1}).format(v);
 for(let v=lo;v<=hi+step*.1;v+=step){const n=Math.abs(v)<step/100?0:v;el(s,'line',{x1:L,x2:R,y1:y(n),y2:y(n),stroke:n===0?'#b8c6d6':'#7994ab',opacity:n===0?.82:.28,'stroke-dasharray':n===0?'none':'2 4'});el(s,'text',{x:L-6,y:y(n)+4,'text-anchor':'end','font-size':12,fill:'#dbe4e9'},tick(n))}
 const color=metric==='stock'?'#c5e1ef':metric==='nsa'?'#8ccab9':'#e6bd92';
 if(metric==='stock'){
  const d=nums.map((n,i)=>(i?'L':'M')+x(i).toFixed(2)+' '+y(n).toFixed(2)).join(' ');
  const defs=el(s,'defs'),grad=el(defs,'linearGradient',{id:'etf-water-fill',x1:0,y1:0,x2:0,y2:1,gradientUnits:'objectBoundingBox'});el(grad,'stop',{offset:'0%','stop-color':'#86bbe2','stop-opacity':'.32'});el(grad,'stop',{offset:'100%','stop-color':'#86bbe2','stop-opacity':'.035'});
  el(s,'path',{d:d+'L'+R+' '+y(0)+'L'+L+' '+y(0)+'Z',fill:'url(#etf-water-fill)'});
  el(s,'path',{d,stroke:color,fill:'none','stroke-width':2.4,'stroke-linejoin':'round','data-series':metric});
 }else{
  const defs=el(s,'defs'),pattern=el(defs,'pattern',{id:'etf-disposal-'+metric,width:5,height:5,patternUnits:'userSpaceOnUse',patternTransform:'rotate(45)'});
  el(pattern,'rect',{width:5,height:5,fill:'#834959'});el(pattern,'line',{x1:0,x2:0,y1:0,y2:5,stroke:'#f2bbc5','stroke-width':2});
  nums.forEach((n,i)=>{const w=Math.min(18,Math.max(1.5,span*.72));const rect=el(s,'rect',{x:x(i)-w/2,y:Math.min(y(0),y(n)),width:w,height:Math.abs(y(n)-y(0)),fill:n<0?'url(#etf-disposal-'+metric+')':color,opacity:.95,'data-quarter':rows[i].quarter,'data-sign':n<0?'negative':n>0?'positive':'zero'});el(rect,'title',{},rows[i].quarter+' · '+bn(rows[i][metric])+' USD bn'+(metric==='saar'?'/year':''))});
 }
 const ticks=compact?[0,Math.floor((rows.length-1)/2),rows.length-1]:[0,Math.floor((rows.length-1)/4),Math.floor((rows.length-1)/2),Math.floor((rows.length-1)*3/4),rows.length-1];
 ticks.forEach((i,j)=>el(s,'text',{x:x(i),y:B+22,'text-anchor':j===0?'start':j===ticks.length-1?'end':'middle','font-size':12,fill:'#dbe4e9'},rows[i].quarter.replace(':',' ')));
 [b,a].forEach((q,j)=>{const i=rows.findIndex(r=>r.quarter===q);if(i<0)return;
  const xx=x(i),yy=y(nums[i]),marker=j?'A':'B';
  el(s,'line',{x1:xx,x2:xx,y1:T,y2:B,stroke:j?'#f7e5c7':'#a5b9d7','stroke-dasharray':j?'5 3':'2 3',opacity:.87});
  const dot=j?el(s,'circle',{cx:xx,cy:yy,r:4.5,fill:color,stroke:'#141d32','stroke-width':1.3,'data-marker':marker}):el(s,'path',{d:`M${xx} ${yy-5}l5 5-5 5-5-5Z`,fill:'#15223c',stroke:color,'stroke-width':1.8,'data-marker':marker});
  el(dot,'title',{},q+' · '+bn(rows[i][metric])+' USD bn'+(metric==='saar'?'/year':''));
  el(s,'text',{x:Math.min(R-8,Math.max(L+8,xx)),y:j?14:29,'font-size':12,'font-weight':700,'text-anchor':'middle',fill:'#f2e5cb'},marker);
 });
}
function cell(tr,txt,label){const c=document.createElement('td');c.setAttribute('role','cell');const name=document.createElement('span');name.className='etf-field';name.setAttribute('aria-hidden','true');name.textContent=label;const value=document.createElement('span');value.className='etf-value';value.textContent=txt;c.append(name,value);tr.append(c)}
function composition(q,group){
 const bar=$('etf-composition'),legend=$('etf-composition-legend'),n=labels();bar.replaceChildren();legend.replaceChildren();
 groups[group].forEach((k,i)=>{
  const o=observation(q,k),seg=document.createElement('span');seg.className='etf-segment';seg.style.setProperty('--segment',colors[i]);seg.style.flexBasis=Math.max(0,o.share)+'%';seg.title=n[k]+': '+pct(o.share);seg.dataset.series=k;bar.append(seg);
  const li=document.createElement('li'),button=document.createElement('button');button.type='button';button.setAttribute('aria-controls','etf-stock-chart etf-nsa-chart etf-saar-chart etf-rows');button.dataset.series=k;button.setAttribute('aria-pressed',String($('etf-series').value===k));button.style.setProperty('--component',colors[i]);
  const name=document.createElement('span');name.className='etf-component-name';name.textContent=n[k];const share=document.createElement('strong');share.textContent=pct(o.share);
  const track=document.createElement('span');track.className='etf-component-track';track.setAttribute('aria-hidden','true');const fill=document.createElement('i');fill.style.width=Math.max(0,o.share)+'%';track.append(fill);button.append(name,share,track);
  button.addEventListener('click',()=>{$('etf-series').value=k;render();legend.querySelector('button[data-series="'+k+'"]').focus({preventScroll:true})});li.append(button);legend.append(li);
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
  const o=compare(a,b,k),tr=document.createElement('tr');tr.setAttribute('role','row');tr.dataset.series=k;if(k===key)tr.dataset.selected='true';if(k==='debt')tr.dataset.subtotal='true';
  const th=document.createElement('th');th.scope='row';th.setAttribute('role','rowheader');th.textContent=n[k];tr.append(th);
  const headings=[t('A 余额','A balance'),t('B 余额','B balance'),t('A 余额占比','A balance share'),t('A 季度交易 NSA','A quarter NSA'),t('B 季度交易 NSA','B quarter NSA'),t('A 年率 SAAR','A annual rate SAAR'),t('B 年率 SAAR','B annual rate SAAR')];[bn(o.A.stock),bn(o.B.stock),pct(o.A.share),signed(o.A.nsa),signed(o.B.nsa),signed(o.A.saar),signed(o.B.saar)].forEach((v,i)=>cell(tr,v,headings[i]));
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
