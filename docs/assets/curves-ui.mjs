import {language,translate} from './lang.mjs';
import {rows,dailyRows,months,findCurve,compare,bp,pct} from './curves.mjs';
const $=id=>document.getElementById(id);
const A=rows.at(-1)[0], B='2023-06-30';
let selectedRows=rows;
let dates=selectedRows.map(r=>r[0]),history=selectedRows.map(r=>[r[0],r[8]-r[4]]);
function options(preserve=false){
 const prev=['curve-a','curve-b'].map(id=>$(id).value);
 selectedRows=$('curve-frequency').value==='daily'?dailyRows:rows;
 dates=selectedRows.map(r=>r[0]);
 history=selectedRows.map(r=>[r[0],r[8]-r[4]]);
 for(const [i,id] of ['curve-a','curve-b'].entries()){
  const el=$(id);el.replaceChildren();let group=null,year='';
  for(const date of [...dates].reverse()){
   if(date.slice(0,4)!==year){year=date.slice(0,4);group=document.createElement('optgroup');group.label=year;el.append(group)}
   const o=document.createElement('option');o.value=date;o.textContent=date;group.append(o);
  }
  const fallback=i===0?A:B;
  // Keep the date if available, otherwise use its actual month-end or default.
  el.value=preserve?(dates.includes(prev[i])?prev[i]:dates.find(d=>d.slice(0,7)===prev[i].slice(0,7))||fallback):fallback;
 }
}
const NS='http://www.w3.org/2000/svg';
function el(parent,tag,attrs={},content=''){
 const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));
 if(content!=='')n.textContent=content;parent.append(n);return n;
}
const colors={a:'#82c7ac',b:'#e5bf88',grid:'#304158',text:'#a7b2c3'};
function line(s,x1,y1,x2,y2,other={}){return el(s,'line',{x1,y1,x2,y2,stroke:colors.grid,...other});}
function label(s,x,y,t,anchor='middle',attrs={}){return el(s,'text',{x,y,fill:colors.text,'text-anchor':anchor,'font-size':12,...attrs},t);}
function plotCurves(a,b){
 const s=$('yield-plot');s.replaceChildren();
 const left=56,right=468,top=22,bottom=229,max=Math.max(600,Math.ceil(Math.max(...dailyRows.flatMap(r=>r.slice(1)))/100)*100);
 const x=m=>left+(Math.log(m/3)/Math.log(360/3))*(right-left);
 const y=v=>bottom-v/max*(bottom-top);
 for(let v=0;v<=max;v+=100){line(s,left,y(v),right,y(v));label(s,left-8,y(v)+4,v/100+'%','end')}
 for(const m of [3,6,12,24,60,120,360]){line(s,x(m),top,x(m),bottom,{opacity:.5});label(s,x(m),bottom+18,m<12?m+'M':m/12+'Y')}
 for(const [r,color,dashed] of [[b,colors.b,true],[a,colors.a,false]]){
  el(s,'path',{d:r.slice(1).map((v,i)=>(i?'L':'M')+x(months[i]).toFixed(2)+' '+y(v).toFixed(2)).join(' '),fill:'none',stroke:color,'stroke-width':2.8,'stroke-dasharray':dashed?'7 5':'none','stroke-linejoin':'round','stroke-linecap':'round'});
  r.slice(1).forEach((v,i)=>el(s,'circle',{cx:x(months[i]),cy:y(v),r:3.2,fill:dashed?'#111c2d':color,stroke:color,'stroke-width':1.4}));
 }
 label(s,(left+right)/2,bottom+37,translate('期限（对数尺度）','Maturity (log scale)'));
 s.setAttribute('aria-label',translate('两期收益率曲线比较：','Yield curves for ')+a[0]+' / '+b[0]+translate('；详细数值见下表。','; exact values in the following table.'));
}
function plotSpreads(a,b){
 const s=$('spread-plot');s.replaceChildren();
 const left=56,right=468,top=24,bottom=172,limit=Math.max(150,Math.ceil(Math.max(...dailyRows.map(r=>Math.abs(r[8]-r[4])))/50)*50),low=-limit,high=limit;
 const time=d=>Date.parse(d+'T00:00:00Z');const minTime=time(dates[0]),maxTime=time(dates.at(-1));
 const x=i=>left+(time(dates[i])-minTime)/(maxTime-minTime)*(right-left);
 const y=v=>bottom-(v-low)/(high-low)*(bottom-top);
 for(let v=low;v<=high;v+=50){
  line(s,left,y(v),right,y(v),v===0?{stroke:'#95a6bf','stroke-dasharray':'5 4'}:{});
  label(s,left-8,y(v)+4,v===0?'0':(v>0?'+'+v:'−'+Math.abs(v)),'end');
 }
 for(const year of [...new Set(dates.map(d=>d.slice(0,4)))]){const i=dates.findIndex(d=>d.startsWith(year));line(s,x(i),top,x(i),bottom,{opacity:.5});label(s,x(i),bottom+18,year);}
 el(s,'path',{d:history.map((r,i)=>(i?'L':'M')+x(i).toFixed(2)+' '+y(r[1]).toFixed(2)).join(' '),fill:'none',stroke:'#98b4df','stroke-width':2.7});
 for(const [r,color] of [[b,colors.b],[a,colors.a]]){const i=dates.indexOf(r[0]);line(s,x(i),top,x(i),bottom,{stroke:color,'stroke-dasharray':'4 4'});el(s,'circle',{cx:x(i),cy:y(history[i][1]),r:4.8,fill:color,stroke:'#0b1220','stroke-width':1.5})}
 s.setAttribute('aria-label',$('curve-frequency').value==='daily'?translate('2022年至2026年每日公布的10年减2年利差（基点）。','Daily published 10-year minus 2-year spread, 2022–2026, in basis points.'):translate('2022年至2026年月末10年减2年利差（基点）。','Month-end 10-year minus 2-year spread, 2022–2026, in basis points.'));
}
function render(){
 const a=findCurve($('curve-a').value),b=findCurve($('curve-b').value),c=compare(a,b);
 $('date-a').textContent=a[0];$('date-b').textContent=b[0];
 $('spread-a').textContent=bp(c.a10_2);$('spread-b').textContent=bp(c.b10_2);$('spread-change').textContent=bp(c.change);
 $('short-spread').textContent=bp(c.a10_3)+' / '+bp(c.b10_3);
 $('curve-label-a').textContent='A · '+a[0];$('curve-label-b').textContent='B · '+b[0];
 $('curve-table-a').textContent='A · '+a[0];$('curve-table-b').textContent='B · '+b[0];
 const desc=val=>val<0?translate('倒挂','inverted'):val>0?translate('正利差','positive spread'):translate('平坦','flat');
 $('curve-status').textContent=translate('10年与2年利差：A 为','10Y–2Y: A is ')+desc(c.a10_2)+translate('；B 为','; B is ')+desc(c.b10_2)+translate('。A 减 B 等于 ','; A minus B equals ')+bp(c.change)+'.';
 $('curve-status').setAttribute('data-state','balanced');
 const body=$('curve-rows');body.replaceChildren();
 months.forEach((m,i)=>{
  const tr=document.createElement('tr'),th=document.createElement('th');th.scope='row';th.textContent=language()==='zh'?(m<12?m+'个月':m/12+'年'):(m<12?m+'M':m/12+'Y');tr.append(th);
  for(const v of [pct(a[i+1]),pct(b[i+1]),bp(c.deltas[i])]){const td=document.createElement('td');td.textContent=v;tr.append(td)}body.append(tr)
 });
 plotCurves(a,b);plotSpreads(a,b);
}
options();
$('curve-frequency').addEventListener('change',()=>{options(true);render()});
for(const id of ['curve-a','curve-b'])$(id).addEventListener('change',render);
$('curve-reset').addEventListener('click',()=>{$('curve-frequency').value='monthly';options();render()});
document.addEventListener('market-language',render);render();
