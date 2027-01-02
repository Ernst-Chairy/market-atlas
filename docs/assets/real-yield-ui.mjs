import {maturities,dates,observation,series,compare} from './real-yield.mjs?v=db3f5ba34576';
import {translate as t} from './lang.mjs';
import {bp,pct} from './curves.mjs';
const $=id=>document.getElementById(id),NS='http://www.w3.org/2000/svg';
const keys=['nominal','real','proxy'],colors=['#bdddf7','#c5a8e5','#e8c9a0'];
const labels=()=>[t('名义','Nominal'),t('实际','Real'),t('通胀补偿近似','Inflation compensation proxy')];
const val=(n,key)=>n===null?'—':key==='proxy'?(n/100).toFixed(2)+t(' 个百分点',' pp'):pct(n),diff=n=>n===null?'—':bp(n);
function el(s,tag,attrs={},text=''){const n=document.createElementNS(NS,tag);Object.entries(attrs).forEach(([k,v])=>n.setAttribute(k,String(v)));if(text!=='')n.textContent=text;s.append(n);return n}
function graph(year,a,b){
 const whole=series(year),s=$('real-chart'),between=$('real-chart-window').value==='between',start=a<b?a:b,end=a>b?a:b;
 const all=between?whole.filter(r=>r.date>=start&&r.date<=end):whole;s.replaceChildren();
 $('real-chart-coverage').textContent=all[0].date+' – '+all.at(-1).date+' · '+all.length+' '+t('个公布日','published dates');
 const view=$('real-traces').value,visible=keys.filter(k=>view==='all'||(view==='proxy'?k==='proxy':k!=='proxy'));
 const dual=view==='all',proxyOnly=view==='proxy';
 s.setAttribute('aria-label',t('历史公布日曲线：','Published-day history: ')+visible.map(k=>labels()[keys.indexOf(k)]).join(', ')+' · '+all[0].date+' – '+all.at(-1).date);
 $('real-axis-note').textContent=dual?t('左轴为收益率（%），右轴为差值（百分点）；两轴仅数值刻度相同。阴影是名义与实际间距，不是不确定区间。','Left axis: yields (%); right: difference (pp). Only the numerical scales are shared. Shading is the gap between yields, not an uncertainty band.'):proxyOnly?t('独立百分点纵轴：名义减实际是通胀补偿近似，不是实际通胀率。','Independent percentage-point axis: nominal minus real is an inflation-compensation proxy, not realized inflation.'):t('独立百分比纵轴：名义与TIPS实际收益率。阴影是两者间距，不是不确定区间。','Independent percentage axis: nominal and TIPS real yields. Shading is their gap, not an uncertainty band.');
 document.querySelectorAll('.real-legend span').forEach((e,i)=>e.hidden=!visible.includes(keys[i]));
 const nums=all.flatMap(r=>visible.map(k=>r[k])).filter(v=>v!==null);
 if(!nums.length)return;
 const W=Math.max(240,Math.round(s.getBoundingClientRect().width)),H=W<600?318:350,L=52,R=W-(dual?53:13),T=37,B=H-38;
 s.setAttribute('viewBox',`0 0 ${W} ${H}`);
 const lo=Math.min(0,Math.floor(Math.min(...nums)/100)*100),hi=Math.max(lo+100,Math.ceil(Math.max(...nums)/100)*100);
 const x=i=>all.length===1?(L+R)/2:L+(R-L)*i/(all.length-1),y=n=>B-(B-T)*(n-lo)/(hi-lo);
 for(let v=lo;v<=hi;v+=100){el(s,'line',{x1:L,x2:R,y1:y(v),y2:y(v),stroke:v===0?'#e3c5a0':'#8da6ba',opacity:v===0?.84:.26,'stroke-dasharray':v===0?'none':'2 4'});el(s,'text',{x:L-7,y:y(v)+4,'text-anchor':'end','font-size':11.5,fill:'#dce5f0'},(v/100).toFixed(1)+(proxyOnly?' pp':'%'));if(dual)el(s,'text',{x:R+6,y:y(v)+4,'text-anchor':'start','font-size':11.5,fill:'#e8c9a0','data-axis':'proxy'},(v/100).toFixed(1)+' pp')}
 if(!proxyOnly&&all.length>1&&all.every(r=>r.nominal!==null&&r.real!==null)){
  const top=all.map((r,i)=>(i?'L':'M')+x(i).toFixed(2)+' '+y(r.nominal).toFixed(2)).join(' ');
  const bottom=[...all].reverse().map((r,i)=>'L'+x(all.length-1-i).toFixed(2)+' '+y(r.real).toFixed(2)).join(' ');
  el(s,'path',{d:top+bottom+'Z',fill:'#a4c8d8','fill-opacity':'.10','data-yield-gap':''});
 }
 keys.forEach((key,k)=>{
  if(!visible.includes(key))return;let d='',prev=false;all.forEach((r,i)=>{const v=r[key];if(v===null){prev=false;return}d+=(prev?'L':'M')+x(i).toFixed(2)+' '+y(v).toFixed(2)+' ';prev=true});
  el(s,'path',{d,stroke:colors[k],fill:'none','stroke-width':k===0?2.1:1.8,'stroke-dasharray':['','7 3','2 4'][k],'data-series':key});
 });
 const tickIndices=all.length===1?[0]:W<450?[0,all.length-1]:[0,Math.floor((all.length-1)/2),all.length-1];
 [...new Set(tickIndices)].forEach((i,j,list)=>el(s,'text',{x:x(i),y:B+23,'font-size':12,fill:'#dce5f0','text-anchor':list.length===1?'middle':j===0?'start':j===list.length-1?'end':'middle'},all[i].date));
 [b,a].forEach((date,j)=>{
  const i=all.findIndex(r=>r.date===date);if(i<0)return;
  const xx=x(i),marker=j?'A':'B';
  el(s,'line',{x1:xx,x2:xx,y1:T,y2:B,stroke:j?'#f3ede0':'#a7bbdc','stroke-dasharray':j?'5 3':'2 3',opacity:.9});
  el(s,'text',{x:Math.max(L+8,Math.min(R-8,xx)),y:j?14:29,'font-size':12,'text-anchor':'middle','font-weight':'700',fill:'#e8d8b8'},marker);
  keys.forEach((key,k)=>{if(!visible.includes(key)||all[i][key]===null)return;const yy=y(all[i][key]),c=j?el(s,'circle',{cx:xx,cy:yy,r:4,fill:colors[k],stroke:'#101a36','stroke-width':1.2,'data-marker':marker}):el(s,'path',{d:`M${xx} ${yy-5}l5 5-5 5-5-5Z`,fill:'#111c32',stroke:colors[k],'stroke-width':1.6,'data-marker':marker});el(c,'title',{},date+' · '+labels()[k]+': '+val(all[i][key],key))});
 });
}
function cell(tr,a,b,key){
 const c=document.createElement('td');
 for(const [marker,v] of [['A',a],['B',b]]){const item=document.createElement('span');item.className='real-maturity-reading';item.dataset.date=marker;const tag=document.createElement('small');tag.textContent=marker;const num=document.createElement('span');num.className='real-maturity-value';num.textContent=v===null?'—':key==='proxy'?(v/100).toFixed(2):pct(v);item.append(tag,num);c.append(item)}
 tr.append(c)
}
function render(){
 const a=$('real-date-a').value,b=$('real-date-b').value,year=Number($('real-tenor').value),r=compare(a,b,year);
 if(!r)return;
 $('real-observation-date').textContent=a;
 keys.forEach(k=>{$('real-'+k).textContent=val(r.first[k],k);$('real-'+k+'-b').textContent=val(r.second[k],k);$('real-'+k+'-delta').textContent=t('相较 B：','Versus B: ')+diff(r.delta[k])});
 $('real-reference-date').textContent=b;
 const body=$('real-rows');body.replaceChildren();
 maturities.forEach(m=>{const o=compare(a,b,m),tr=document.createElement('tr');tr.dataset.maturity=m;if(m===year)tr.dataset.selected='true';
  const th=document.createElement('th');th.scope='row';const button=document.createElement('button');button.type='button';button.dataset.maturity=m;button.setAttribute('aria-pressed',String(m===year));button.setAttribute('aria-controls','real-chart');button.textContent=t(m+'年',m+'Y');button.addEventListener('click',()=>{$('real-tenor').value=String(m);render();body.querySelector('button[data-maturity="'+m+'"]').focus({preventScroll:true})});th.append(button);tr.append(th);
  keys.forEach(k=>cell(tr,o.first[k],o.second[k],k));body.append(tr)
 });
 graph(year,a,b);
}
for(const [id,initial] of [['real-date-a',dates.at(-1)],['real-date-b',dates[0]]]){
 const menu=$(id);let year='',group;
 dates.forEach(date=>{if(date.slice(0,4)!==year){year=date.slice(0,4);group=document.createElement('optgroup');group.label=year;menu.append(group)}
  const opt=document.createElement('option');opt.value=date;opt.textContent=date;group.append(opt)});
 menu.value=initial;menu.addEventListener('change',render);
}
$('real-tenor').addEventListener('change',render);$('real-chart-window').addEventListener('change',render);$('real-traces').addEventListener('change',render);
$('real-reset').addEventListener('click',()=>{$('real-date-a').value=dates.at(-1);$('real-date-b').value=dates[0];$('real-tenor').value='10';$('real-chart-window').value='all';$('real-traces').value='all';render()});
document.addEventListener('market-language',render);render();

let redraw,lastWidth=0;new ResizeObserver(([entry])=>{const w=entry.contentRect.width;if(w===lastWidth)return;lastWidth=w;clearTimeout(redraw);redraw=setTimeout(render,70)}).observe($('real-yield-study'));
