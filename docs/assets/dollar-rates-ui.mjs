import {translate as t} from './lang.mjs';
import {changes,sample,rolling,fullCorrelation} from './dollar-rates.mjs';
const $=id=>document.getElementById(id), n=v=>v===null?'—':v.toFixed(3), signed=(v,d=2)=>(v>0?'+':'')+v.toFixed(d);
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
$('dollar-end').innerHTML=changes.map((r,i)=>'<option value="'+i+'">'+r.date+'</option>').reverse().join('');
$('dollar-end').value=String(changes.length-1);
let lastKey='',history=[];
const line=(x1,y1,x2,y2,color='#7c8a9859')=>'<path d="M'+x1+' '+y1+'L'+x2+' '+y2+'" stroke="'+color+'" fill="none"/>';
const text=(x,y,label,anchor='middle')=>'<text x="'+x+'" y="'+y+'" font-size="12" fill="#36475b" text-anchor="'+anchor+'">'+esc(label)+'</text>';
function render(){
 const end=Number($('dollar-end').value),window=Number($('dollar-window').value),tenor=Number($('dollar-tenor').value),s=sample(end,window,tenor);
 if(!s)return;
 const r=s.rows.at(-1),key=s.key;
 $('dollar-coverage').textContent=s.first+' → '+s.last+' · '+s.rows.length+' / '+window+' '+t('个共同观测变化','common-observation changes')+' · '+t('实际间隔：','Calendar span: ')+(s.rows.reduce((sum,o)=>sum+o.days,0))+' '+t('日','days');
 $('dollar-r').textContent=n(s.coefficient);
 $('dollar-window-state').textContent=s.complete?(s.coefficient===null?t('零方差，不可计算','Zero variance: undefined'):t('完整窗口','Complete window')):t('不足完整窗口，不计算相关值','Incomplete window: correlation undefined');
 $('dollar-full-r').textContent=n(fullCorrelation(tenor));
 $('dollar-direction').textContent=[s.same,s.opposite,s.zero].join(' / ');
 // A composition ribbon for actual known pairs only; no change to sign counts.
 ['same','opposite','zero'].forEach(key=>{
   const el=$('dollar-direction-ribbon').querySelector('[data-direction="'+key+'"]'),count=s[key];
   el.style.flexBasis=(100*count/s.rows.length)+'%';
   el.dataset.count=String(count);
 });
 $('dollar-levels').textContent=r.index.toFixed(4)+' / '+(r[tenor===2?'rate2':'rate10']/100).toFixed(2)+'%';
 const cacheKey=window+':'+tenor;if(cacheKey!==lastKey){history=rolling(window,tenor);lastKey=cacheKey}
 const left=63,right=523,top=32,bottom=236;
 const x=i=>left+i/(history.length-1)*(right-left),y=v=>bottom-(v+1)/2*(bottom-top);
 let out='';for(const v of [-1,-.5,0,.5,1])out+=line(left,y(v),right,y(v),v===0?'#4a687e':'#7c8a9859')+text(left-6,y(v)+4,v.toFixed(1),'end');
 let points='',started=false;
 history.forEach((r,i)=>{if(r.value===null){started=false;return}points+=(started?'L':'M')+x(i).toFixed(2)+' '+y(r.value).toFixed(2);started=true});
 out+='<path data-series="rolling" d="'+points+'" stroke="#287477" stroke-width="2.1" fill="none"/>';
 out+=line(x(end),top,x(end),bottom,'#93623a');
 if(s.coefficient!==null)out+='<circle cx="'+x(end)+'" cy="'+y(s.coefficient)+'" r="4" fill="#93623a"><title>'+r.date+': '+n(s.coefficient)+'</title></circle>';
 [0,Math.floor(history.length/2),history.length-1].forEach((i,j)=>out+=text(x(i),258,history[i].date,['start','middle','end'][j]));
 $('dollar-rolling').innerHTML=out;
 const maxX=Math.max(.01,...s.rows.map(o=>Math.abs(o.dollar)))*1.08,maxY=Math.max(1,...s.rows.map(o=>Math.abs(o[key])))*1.08;
 const sx=v=>left+(v/maxX+1)/2*(right-left),sy=v=>bottom-(v/maxY+1)/2*(bottom-top);
 out='';for(const v of [-1,-.5,0,.5,1]){out+=line(sx(v*maxX),top,sx(v*maxX),bottom,v===0?'#4a687e':'#7c8a9859')+text(sx(v*maxX),258,(v*maxX).toFixed(2),v===-1?'start':v===1?'end':'middle');out+=line(left,sy(v*maxY),right,sy(v*maxY),v===0?'#4a687e':'#7c8a9859')+text(left-6,sy(v*maxY)+4,(v*maxY).toFixed(1),'end')}
 for(const o of s.rows){
  const sign=Math.sign(o.dollar)*Math.sign(o[key]),kind=sign>0?'same':sign<0?'opposite':'zero',color=sign>0?'#287477':sign<0?'#945c31':'#566375';
  const cx=sx(o.dollar),cy=sy(o[key]);
  // Same is filled, opposite is a ring, zero has a crossbar: never color alone.
  out+='<circle data-pair="'+o.date+'" data-direction="'+kind+'" cx="'+cx.toFixed(2)+'" cy="'+cy.toFixed(2)+'" r="3.6" fill="'+(sign>0?color:'none')+'" stroke="'+color+'" stroke-width="'+(sign>0?'1':'1.7')+'"><title>'+o.previous+' → '+o.date+'; '+signed(o.dollar,5)+'%; '+signed(o[key],0)+' bp</title></circle>';
  if(sign===0)out+='<path data-zero-mark d="M'+(cx-2.8).toFixed(2)+' '+cy.toFixed(2)+'H'+(cx+2.8).toFixed(2)+'" stroke="'+color+'" stroke-width="1.25" pointer-events="none"/>';
 }
 $('dollar-scatter').innerHTML=out;
 // Keep the same seven native table fields; explicit roles and bilingual
 // labels make the responsive ledger readable without horizontal scrolling.
 const cell=(i,value)=>{
  const labels=[['前一观察','Previous'],['当前观察','Current'],['间隔天数','Calendar days'],['美元指数','Dollar index'],['美元变化 %','Dollar change %'],['国债收益率 %','Yield %'],['收益率变化 bp','Yield change bp']];
  const tag=i===1?'th':'td',attrs=i===1?' scope="row" role="rowheader"':' role="cell"';
  return '<'+tag+attrs+' data-label="'+esc(t(...labels[i]))+'">'+value+'</'+tag+'>';
 };
 $('dollar-pairs').innerHTML=[...s.rows].reverse().map(o=>'<tr role="row">'+[o.previous,o.date,o.days,o.index.toFixed(4),signed(o.dollar,5),(o[tenor===2?'rate2':'rate10']/100).toFixed(2),signed(o[key],0)].map((v,i)=>cell(i,v)).join('')+'</tr>').join('');
}
for(const id of ['dollar-end','dollar-window','dollar-tenor'])$(id).addEventListener('change',render);
document.addEventListener('market-language',render);render();
