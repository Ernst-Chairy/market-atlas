import {dates,period,assets} from './tic.mjs?v=aad2eea1c50e';
import {language,translate} from './lang.mjs';
const $=id=>document.getElementById(id);
const keys=['change','net','valuation','residual'];
const names={change:['持仓变化','Holdings'],net:['净交易','Transactions'],valuation:['估值变化','Valuation'],residual:['其他残差','Residual']};
const colors={change:'#c9d2bb',net:'#82c7ac',valuation:'#9daaca',residual:'#e5bf88'};
function text(n,sign=true){return (sign&&n>0?'+':'')+(n/1000).toLocaleString(language()==='zh'?'zh-CN':'en-US',{minimumFractionDigits:3,maximumFractionDigits:3})}
const NS='http://www.w3.org/2000/svg';
function svg(p,tag,attrs,txt=''){const e=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));if(txt)e.textContent=txt;p.append(e);return e}
function axis(s,values,{left=86,right=525,top=28,bottom=243}={}){
 let lo=Math.min(0,...values),hi=Math.max(0,...values);if(hi===lo){hi=1000;lo=-1000}
 const unit=10**Math.floor(Math.log10((hi-lo)/4)),step=([1,2,5,10].find(a=>(hi-lo)/(a*unit)<=4)||10)*unit;
 lo=Math.floor(lo/step)*step;hi=Math.ceil(hi/step)*step;
 const y=v=>bottom-(v-lo)/(hi-lo)*(bottom-top);
 for(let i=0;i<=Math.round((hi-lo)/step);i++){
  const v=lo+i*step;svg(s,'line',{x1:left,y1:y(v),x2:right,y2:y(v),stroke:v===0?'#8693a8':'#304158'});
  svg(s,'text',{x:left-8,y:y(v)+4,fill:'#a7b2c3','text-anchor':'end','font-size':12},(v/1000).toLocaleString(language()==='zh'?'zh-CN':'en-US',{maximumFractionDigits:2}));
 }
 return{left,right,top,bottom,y};
}
function charts(r){
 const bars=$('tic-bars');bars.replaceChildren();
 const a=axis(bars,keys.map(k=>r[k])),w=(a.right-a.left)/keys.length;
 for(const [i,k] of keys.entries()){
  const x=a.left+(i+.5)*w,v=r[k],v0=a.y(0),v1=a.y(v);
  const bar=svg(bars,'rect',{x:x-w*.29,y:Math.min(v0,v1),width:w*.58,height:Math.max(.8,Math.abs(v0-v1)),rx:3,fill:colors[k]});
  svg(bar,'title',{},translate(...names[k])+': '+text(v)+' USD bn');
  svg(bars,'text',{x,y:a.bottom+24,fill:'#a7b2c3','text-anchor':'middle','font-size':11},translate(...names[k]));
 }
 bars.setAttribute('aria-label',translate('本期持仓变化、净交易、估值与其他残差对比。','Period holdings change, net transactions, valuation and residual.'));
 const history=$('tic-history');history.replaceChildren();
 const end=r.ledger.at(-1).date, context=r.ledger.length===1?period($('tic-asset').value,dates[Math.max(0,dates.indexOf(end)-11)],end).ledger:r.ledger;
 $('tic-history-period').textContent=translate((r.ledger.length===1?'单月选择：向前展示最多12个月（含所选月）：':'已选区间：')+context[0].date+' — '+end,(r.ledger.length===1?'Single-month selection: up to 12 months of context, ending in ':'Selected period: ')+(r.ledger.length===1?end+' (from '+context[0].date+')':context[0].date+' — '+end));
 const ks=keys.slice(1),b=axis(history,context.flatMap(v=>ks.map(k=>v[k])));
 const x=i=>context.length===1?(b.left+b.right)/2:b.left+i/(context.length-1)*(b.right-b.left);
 for(const [i,k] of ks.entries()){
  let pts=context.map((row,index)=>[x(index),b.y(row[k])]);
  if(pts.length>1)svg(history,'path',{d:pts.map(([x,y],i)=>(i?'L':'M')+x+' '+y).join(' '),fill:'none',stroke:colors[k],'stroke-width':2.1,'stroke-dasharray':['none','6 4','2 4'][i]});
  pts.forEach(([x,y],j)=>{const c=svg(history,'circle',{cx:x,cy:y,r:pts.length>20?2.2:3.6,fill:colors[k]});svg(c,'title',{},context[j].date+' '+translate(...names[k])+': '+text(context[j][k])+' USD bn')});
 }
 const ticks=new Set(Array.from({length:Math.min(4,context.length)},(_,i)=>context.length===1?0:Math.round(i*(context.length-1)/(Math.min(4,context.length)-1))));
 context.forEach((row,i)=>{if(ticks.has(i))svg(history,'text',{x:x(i),y:b.bottom+24,fill:'#a7b2c3','text-anchor':context.length===1?'middle':i===context.length-1?'end':i===0?'start':'middle','font-size':11},row.date)});
 history.setAttribute('aria-label',translate('逐月净交易、估值变化和残差，精确数值在账本。','Monthly transactions, valuation and residual; exact values in the ledger.'));
}
function classContributions(start,end){
 const tbody=$('tic-class-rows');tbody.replaceChildren();
 for(const asset of [...assets.slice(1),assets[0]]){
  const r=period(asset,start,end),row=document.createElement('tr'),th=document.createElement('th');
  th.scope='row';const button=document.createElement('button');
  button.type='button';button.dataset.asset=asset;
  button.setAttribute('aria-pressed',String($('tic-asset').value===asset));
  button.textContent=$('tic-asset').querySelector('option[value="'+asset+'"]').textContent;
  button.addEventListener('click',()=>{$('tic-asset').value=asset;render();$('tic-asset').focus({preventScroll:true})});
  th.append(button);row.append(th);row.dataset.asset=asset;
  for(const k of keys){const td=document.createElement('td');td.dataset.metric=k;td.textContent=text(r[k]);td.title=r[k]+' USD million';row.append(td)}
  tbody.append(row);
 }
}
function render(){
 const status=$('tic-status');let r;
 try{r=period($('tic-asset').value,$('tic-start').value,$('tic-end').value)}catch{
  for(const k of keys)$('tic-'+k).textContent='—';
  $('tic-bars').replaceChildren();$('tic-history').replaceChildren();$('tic-rows').replaceChildren();$('tic-class-rows').replaceChildren();$('tic-history-period').textContent='';status.dataset.state='error';status.textContent=translate('请选择有效区间：起始月不能晚于最后一月。','Choose a valid period: the first month cannot be later than the last month.');document.dispatchEvent(new Event('tic-period'));return;
 }
 for(const k of keys){let v=$('tic-'+k);v.textContent=text(r[k]);v.title=r[k]+' USD million';v.classList.toggle('negative',r[k]<0);v.classList.toggle('positive',r[k]>0&&k!=='residual')}
 status.dataset.state='balanced';status.textContent=translate('期初 '+text(r.opening,false)+' → 期末 '+text(r.closing,false)+' 十亿美元；共 '+r.ledger.length+' 个月。','Opening '+text(r.opening,false)+' → closing '+text(r.closing,false)+' USD bn; '+r.ledger.length+' month(s).');
 $('tic-rows').replaceChildren();
 for(const row of r.ledger){const tr=document.createElement('tr');for(const k of ['date','opening','closing',...keys]){const td=document.createElement('td');td.textContent=k==='date'?row[k]:text(row[k],!['opening','closing'].includes(k));if(k!=='date')td.title=row[k]+' USD million';tr.append(td)}$('tic-rows').append(tr)}
 charts(r);
 classContributions($('tic-start').value,$('tic-end').value);
 document.dispatchEvent(new Event('tic-period'));
}
for(const id of ['tic-start','tic-end']){for(const date of dates){const o=document.createElement('option');o.value=date;o.textContent=date;$(id).append(o)}$(id).addEventListener('change',render)}
$('tic-asset').addEventListener('change',render);
function preset(start,end){$('tic-asset').value='total';$('tic-start').value=start;$('tic-end').value=end;render()}
$('tic-sept').addEventListener('click',()=>preset('2026-09','2026-09'));
$('tic-jan').addEventListener('click',()=>preset('2024-01','2024-01'));
$('tic-all').addEventListener('click',()=>preset(dates[0],dates.at(-1)));
document.addEventListener('market-language',render);
preset('2026-09','2026-09');
