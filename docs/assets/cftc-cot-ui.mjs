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
 const W=Math.max(240,Math.round(s.getBoundingClientRect().width)),H=W<600?294:330,L=share?47:62,R=W-14,T=38,B=H-36;
 s.setAttribute('viewBox',`0 0 ${W} ${H}`);
 const x=i=>L+(R-L)*i/(all.length-1),y=n=>B-(B-T)*(n-lo)/(hi-lo),tick=n=>share?Number(n.toFixed(2))+'%':fmt(n);
 for(let v=lo;v<=hi+step/10;v+=step){const n=Math.abs(v)<step/100?0:v;el(s,'line',{x1:L,x2:R,y1:y(n),y2:y(n),stroke:n===0?'#e2c7a2':'#7893a9',opacity:n===0?.9:.35,'stroke-dasharray':n===0?'none':'2 4'});el(s,'text',{x:L-6,y:y(n)+4,'text-anchor':'end','font-size':11.5,fill:'#dae2ef'},tick(n))}
 let d='',prev=false;all.forEach((r,i)=>{const v=r[field];if(v===null){prev=false;return}d+=(prev?'L':'M')+x(i).toFixed(2)+' '+y(v).toFixed(2)+' ';prev=true});
 const color=share?'#c7ace8':'#b9d9ee';
 el(s,'path',{d,stroke:color,fill:'none','stroke-width':2,'stroke-linejoin':'round','stroke-dasharray':share?'6 3':'','data-series':field});
 const ticks=W<450?[0,all.length-1]:[0,Math.floor((all.length-1)/2),all.length-1];
 ticks.forEach((i,j)=>el(s,'text',{x:x(i),y:B+21,'font-size':12,fill:'#dae2ef','text-anchor':j===0?'start':j===ticks.length-1?'end':'middle'},all[i].date));
 [b,a].forEach((date,j)=>{const i=all.findIndex(r=>r.date===date);if(i<0)return;
  const xx=x(i),yy=y(all[i][field]),marker=j?'A':'B';
  el(s,'line',{x1:xx,x2:xx,y1:T,y2:B,stroke:j?'#f3e1be':'#a5b8d7','stroke-dasharray':j?'5 3':'2 3',opacity:.8});
  el(s,'text',{x:Math.min(R-8,Math.max(L+8,xx)),y:j?14:29,'font-size':12,'text-anchor':'middle','font-weight':'700',fill:'#f1e3c8'},marker);
  const r=all[i],n=j?el(s,'circle',{cx:xx,cy:yy,r:4.5,fill:color,stroke:'#11192c','stroke-width':1,'data-marker':marker}):el(s,'path',{d:`M${xx} ${yy-5}l5 5-5 5-5-5Z`,fill:'#11192c',stroke:color,'stroke-width':1.6,'data-marker':marker});
  el(n,'title',{},date+' · '+(share?pct(r.share):signed(r.net)));
 });
}
function cell(tr,txt,label){const c=document.createElement('td');c.setAttribute('role','cell');c.dataset.label=label;c.textContent=txt;tr.append(c)}
function balance(first,second,category){
 const container=$('cot-balance'),axis=$('cot-balance-axis');container.replaceChildren();axis.replaceChildren();
 const scale=Math.max(1,...[first,second].flatMap(o=>o.positions.map(p=>Math.abs(p.net))));
 axis.dataset.scale=String(scale);axis.setAttribute('aria-label',t('共同对称量尺（手）','Common symmetric scale (contracts)'));
 const axisTitle=document.createElement('span');axisTitle.textContent=t('净头寸（手）','Net positions (contracts)');const axisGrid=document.createElement('div');axisGrid.className='cot-axis-grid';const spacer=document.createElement('span');spacer.textContent='A';spacer.setAttribute('aria-hidden','true');const marks=document.createElement('div');marks.className='cot-axis-labels';for(const v of [-scale,0,scale]){const span=document.createElement('span');span.textContent=signed(v);marks.append(span)}axisGrid.append(spacer,marks,document.createElement('span'));axis.append(axisTitle,axisGrid)
 first.positions.forEach((A,i)=>{
  const B=second.positions[i],row=document.createElement('div');row.className='cot-balance-row';row.dataset.category=A.category;
  const button=document.createElement('button');button.type='button';button.dataset.category=A.category;button.setAttribute('aria-pressed',String(A.category===category));button.setAttribute('aria-controls','cot-net-chart cot-share-chart');button.textContent=names()[i];
  button.addEventListener('click',()=>{$('cot-category').value=A.category;render();container.querySelector('button[data-category="'+A.category+'"]').focus({preventScroll:true})});
  row.append(button);
  for(const [label,p] of [['A',A],['B',B]]){
   const entry=document.createElement('div');entry.className='cot-net-track';entry.dataset.period=label;
   const date=document.createElement('span');date.textContent=label;
   const track=document.createElement('span');track.className='cot-track';track.setAttribute('aria-hidden','true');
   const fill=document.createElement('i');fill.dataset.sign=p.net<0?'negative':p.net>0?'positive':'zero';fill.style.width=(Math.abs(p.net)/scale*50)+'%';fill.style.left=(p.net<0?50-Math.abs(p.net)/scale*50:50)+'%';track.append(fill);
   const out=document.createElement('output');out.textContent=signed(p.net);entry.append(date,track,out);row.append(entry);
  }
  container.append(row);
 });
 $('cot-balance-sum').textContent=t('五类净头寸之和（手）','Sum of the five net positions (contracts)')+' · A: '+signed(first.netBalance)+' · B: '+signed(second.netBalance);
}
function reconcile(o){
 return t(`报告多头 ${fmt(o.reportLong)} + 非报告多头 ${fmt(o.positions[4].long)} = ${fmt(o.totalLong)}；报告空头 ${fmt(o.reportShort)} + 非报告空头 ${fmt(o.positions[4].short)} = ${fmt(o.totalShort)}；两边均等于单边未平仓量。报告头寸各侧已含相同的跨期抵消仓位 ${fmt(o.spread)} 手；五类净头寸合计 ${signed(o.netBalance)}。`,`Reportable long ${fmt(o.reportLong)} + nonreportable long ${fmt(o.positions[4].long)} = ${fmt(o.totalLong)}; reportable short ${fmt(o.reportShort)} + nonreportable short ${fmt(o.positions[4].short)} = ${fmt(o.totalShort)}; both equal single-sided open interest. Each reported side already includes ${fmt(o.spread)} spreading contracts. Sum of five category nets: ${signed(o.netBalance)}.`);
}
function render(){
 const code=$('cot-market').value,category=$('cot-category').value,a=$('cot-date-a').value,b=$('cot-date-b').value,r=compare(code,a,b,category);
 if(!r)return;
 $('cot-label').textContent=r.first.label+' · '+code+' · '+r.first.week;
 $('cot-previous-label').textContent=r.second.label+' · '+code+' · '+r.second.week;
 $('cot-date-label-a').textContent=a;$('cot-date-label-b').textContent=b;
 $('cot-oi').textContent=fmt(r.first.oi);$('cot-oi-b').textContent=fmt(r.second.oi);$('cot-oi-change').textContent=t('相较 B：','Versus B: ')+signed(r.oiChange);
 $('cot-net').textContent=signed(r.A.net);$('cot-net-b').textContent=signed(r.B.net);$('cot-net-change').textContent=t('相较 B：','Versus B: ')+signed(r.netChange);
 $('cot-share').textContent=pct(r.A.share);$('cot-share-b').textContent=pct(r.B.share);$('cot-share-change').textContent=t('相较 B：','Versus B: ')+pp(r.shareChange);
 $('cot-reconcile-a').textContent=reconcile(r.first);$('cot-reconcile-b').textContent=reconcile(r.second);
 const body=$('cot-rows');body.replaceChildren();
 r.first.positions.forEach((A,i)=>{
  const B=r.second.positions[i],tr=document.createElement('tr');tr.setAttribute('role','row');tr.dataset.category=A.category;if(A.category===category)tr.dataset.selected='true';
  const th=document.createElement('th');th.scope='row';th.setAttribute('role','rowheader');th.textContent=names()[i];tr.append(th);
  const labels=[t('A 多头','A long'),t('A 空头','A short'),t('A 跨期抵消仓位','A spreading'),t('A 净头寸','A net'),t('A 净占比','A net share'),t('B 净头寸','B net'),t('净头寸 A−B','Net A−B')];[fmt(A.long),fmt(A.short),A.spread===null?'—':fmt(A.spread),signed(A.net),pct(A.share),signed(B.net),signed(A.net-B.net)].forEach((v,i)=>cell(tr,v,labels[i]));
  body.append(tr);
 });
 balance(r.first,r.second,category);plot(code,category,a,b);plot(code,category,a,b,true);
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
