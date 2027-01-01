import {analyzeInversion,observedDates} from './curve-episodes.mjs?v=6b5d4f2c195b';
import {translate,language} from './lang.mjs';
import {bp} from './curves.mjs';
const $=id=>document.getElementById(id),NS='http://www.w3.org/2000/svg';
const labelPair=()=> $('inversion-pair').selectedOptions[0]?.textContent||'';
function node(s,tag,attrs={},text=''){const el=document.createElementNS(NS,tag);Object.entries(attrs).forEach(([k,v])=>el.setAttribute(k,String(v)));if(text!=='')el.textContent=text;s.append(el);return el}
function chart(r){
 const s=$('inversion-chart');s.replaceChildren();
 const left=54,right=620,top=22,bottom=210,n=r.series.length;
 const bound=Math.max(25,Math.ceil(Math.max(...r.series.map(x=>Math.abs(x.spread)))/25)*25);
 const x=i=>n===1?(left+right)/2:left+(right-left)*i/(n-1),y=v=>bottom-(v+bound)/(bound*2)*(bottom-top);
 for(const e of r.episodes){
  const width=n===1?7:(right-left)/Math.max(1,n-1),a=Math.max(left,x(e.startIndex)-width/2),b=Math.min(right,x(e.endIndex)+width/2);
  const rect=node(s,'rect',{x:a,y:top,width:Math.max(1,b-a),height:bottom-top,fill:'#bc94d8',opacity:.14,'data-inversion-run':e.start});
  node(rect,'title',{},e.start+' – '+e.lastNegative+' · '+e.count);
 }
 for(const v of [-bound,0,bound]){node(s,'line',{x1:left,x2:right,y1:y(v),y2:y(v),stroke:v===0?'#e5cda3':'#405271','stroke-dasharray':v===0?'5 4':'none'});node(s,'text',{x:left-7,y:y(v)+4,'text-anchor':'end','font-size':11,fill:'#c7d4e8'},v>0?'+'+v:String(v))}
 if(n===1){node(s,'circle',{cx:x(0),cy:y(r.series[0].spread),r:4,fill:'#b7d8f2'})}
 else node(s,'path',{d:r.series.map((p,i)=>(i?'L':'M')+x(i).toFixed(2)+' '+y(p.spread).toFixed(2)).join(' '),stroke:'#b7d8f2','stroke-width':1.8,fill:'none'});
 const ticks=n===1?[0]:[...new Set([0,Math.round((n-1)/2),n-1])];
 ticks.forEach((i,j)=>node(s,'text',{x:x(i),y:bottom+20,fill:'#c7d4e8','font-size':11,'text-anchor':n===1?'middle':j===0?'start':j===ticks.length-1?'end':'middle'},r.series[i].date));
 const mi=r.series.findIndex(p=>p.date===r.minDate);
 const c=node(s,'circle',{cx:x(mi),cy:y(r.minSpread),r:4,fill:'#e7b990',stroke:'#101a33','stroke-width':1});
 node(c,'title',{},translate('最低利差 ','Minimum spread ')+r.minDate+' · '+bp(r.minSpread));
 s.setAttribute('aria-label',labelPair()+' · '+translate('按公布观测顺序的利差（基点），倒挂区间着色。','Spread in basis points by published observation order, negative runs shaded.')+' '+r.series[0].date+' — '+r.latest.date);
}
function textCell(row,text){const td=document.createElement('td');td.textContent=text;row.append(td)}
function render(){
 const target=$('inversion-rows');target.replaceChildren();let r;
 try{r=analyzeInversion($('inversion-pair').value,$('inversion-start').value,$('inversion-end').value)}
 catch{
  for(const id of ['inversion-count','inversion-negative','inversion-min','inversion-longest','inversion-latest','inversion-sample'])$(id).textContent='—';
  $('inversion-chart').replaceChildren();$('inversion-status').dataset.state='error';$('inversion-status').textContent=translate('请选择有效的公布日区间，起始日不能晚于末日。','Choose a valid published-date window; start cannot follow end.');return;
 }
 $('inversion-count').textContent=String(r.episodes.length);
 $('inversion-negative').textContent=r.negative+' / '+r.sample;
 $('inversion-min').textContent=bp(r.minSpread)+' · '+r.minDate;
 $('inversion-longest').textContent=String(r.longest);
 $('inversion-latest').textContent=bp(r.latest.spread)+' · '+r.latest.date;
 $('inversion-sample').textContent=translate('观测 '+r.sample+' 次；负 '+r.negative+'，零 '+r.flat+'，正 '+r.positive+'。','Observations '+r.sample+'; negative '+r.negative+', zero '+r.flat+', positive '+r.positive+'.');
 $('inversion-status').dataset.state='balanced';
 $('inversion-status').textContent=translate('所选 '+labelPair()+'，'+r.series[0].date+' 至 '+r.latest.date+'。负利差占 '+(r.negative/r.sample*100).toFixed(1)+'%。','Selected '+labelPair()+', '+r.series[0].date+' to '+r.latest.date+'. Negative spread: '+(r.negative/r.sample*100).toFixed(1)+'% of observations.');
 chart(r);
 for(const e of r.episodes){
  const row=document.createElement('tr'),th=document.createElement('th');th.scope='row';th.textContent=e.start;row.append(th);
  textCell(row,e.lastNegative);textCell(row,e.nextNonnegative?e.nextNonnegative.date+' · '+bp(e.nextNonnegative.spread):translate('区间外未知','Unknown beyond window'));
  textCell(row,String(e.count));textCell(row,bp(e.min)+' · '+e.minDate);
  const status=[e.leftCensored?translate('左端截尾','Left-censored'):'',e.rightCensored?translate('右端截尾','Right-censored'):''].filter(Boolean);
  if(e.count===r.longest)status.push(translate('最长观测段','Longest observed run'));
  textCell(row,status.join(' · ')||translate('完整观测段','Bounded within window'));
  row.dataset.leftCensored=String(e.leftCensored);row.dataset.rightCensored=String(e.rightCensored);row.dataset.count=String(e.count);target.append(row);
 }
 if(!r.episodes.length){const row=document.createElement('tr'),td=document.createElement('td');td.colSpan=6;td.textContent=translate('所选公布日内没有严格负利差。','No strictly negative spread in the selected observations.');row.append(td);target.append(row)}
}
for(const id of ['inversion-start','inversion-end']){
 const el=$(id);let year='',group=null;
 for(const date of observedDates){if(date.slice(0,4)!==year){year=date.slice(0,4);group=document.createElement('optgroup');group.label=year;el.append(group)}
  const o=document.createElement('option');o.value=date;o.textContent=date;group.append(o)}
 el.value=id==='inversion-start'?observedDates[0]:observedDates.at(-1);el.addEventListener('change',render)
}
$('inversion-pair').addEventListener('change',render);
$('inversion-full').addEventListener('click',()=>{$('inversion-start').value=observedDates[0];$('inversion-end').value=observedDates.at(-1);render()});
document.addEventListener('market-language',render);render();
