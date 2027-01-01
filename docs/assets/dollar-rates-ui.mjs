import {translate as t} from './lang.mjs';
import {changes,sample,rolling,fullCorrelation} from './dollar-rates.mjs';
const $=id=>document.getElementById(id), n=v=>v===null?'—':v.toFixed(3), signed=(v,d=2)=>(v>0?'+':'')+v.toFixed(d);
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;');
$('dollar-end').innerHTML=changes.map((r,i)=>'<option value="'+i+'">'+r.date+'</option>').reverse().join('');
$('dollar-end').value=String(changes.length-1);
let lastKey='',history=[];
const line=(x1,y1,x2,y2,color='#94a9c84b')=>'<path d="M'+x1+' '+y1+'L'+x2+' '+y2+'" stroke="'+color+'" fill="none"/>';
const text=(x,y,label,anchor='middle')=>'<text x="'+x+'" y="'+y+'" font-size="12" fill="#dce5f4" text-anchor="'+anchor+'">'+esc(label)+'</text>';
function render(){
 const end=Number($('dollar-end').value),window=Number($('dollar-window').value),tenor=Number($('dollar-tenor').value),s=sample(end,window,tenor);
 if(!s)return;
 const r=s.rows.at(-1),key=s.key;
 $('dollar-coverage').textContent=s.first+' → '+s.last+' · '+s.rows.length+' / '+window+' '+t('个共同观测变化','common-observation changes')+' · '+t('实际间隔：','Calendar span: ')+(s.rows.reduce((sum,o)=>sum+o.days,0))+' '+t('日','days');
 $('dollar-r').textContent=n(s.coefficient);
 $('dollar-window-state').textContent=s.complete?(s.coefficient===null?t('零方差，不可计算','Zero variance: undefined'):t('完整窗口','Complete window')):t('不足完整窗口，不计算相关值','Incomplete window: correlation undefined');
 $('dollar-full-r').textContent=n(fullCorrelation(tenor));
 $('dollar-direction').textContent=[s.same,s.opposite,s.zero].join(' / ');
 $('dollar-levels').textContent=r.index.toFixed(4)+' / '+(r[tenor===2?'rate2':'rate10']/100).toFixed(2)+'%';
 const cacheKey=window+':'+tenor;if(cacheKey!==lastKey){history=rolling(window,tenor);lastKey=cacheKey}
 const x=i=>48+i/(history.length-1)*475,y=v=>236-(v+1)/2*204;
 let out='';for(const v of [-1,-.5,0,.5,1])out+=line(48,y(v),523,y(v),v===0?'#9db9d6':'#94a9c84b')+text(42,y(v)+4,v.toFixed(1),'end');
 let points='',started=false;
 history.forEach((r,i)=>{if(r.value===null){started=false;return}points+=(started?'L':'M')+x(i).toFixed(2)+' '+y(r.value).toFixed(2);started=true});
 out+='<path data-series="rolling" d="'+points+'" stroke="#a1d6dd" stroke-width="1.9" fill="none"/>';
 out+=line(x(end),32,x(end),236,'#dbbf9c');
 if(s.coefficient!==null)out+='<circle cx="'+x(end)+'" cy="'+y(s.coefficient)+'" r="4" fill="#e2c39d"><title>'+r.date+': '+n(s.coefficient)+'</title></circle>';
 [0,Math.floor(history.length/2),history.length-1].forEach((i,j)=>out+=text(x(i),258,history[i].date,['start','middle','end'][j]));
 $('dollar-rolling').innerHTML=out;
 const maxX=Math.max(.01,...s.rows.map(o=>Math.abs(o.dollar)))*1.08,maxY=Math.max(1,...s.rows.map(o=>Math.abs(o[key])))*1.08;
 const sx=v=>48+(v/maxX+1)/2*475,sy=v=>236-(v/maxY+1)/2*204;
 out='';for(const v of [-1,-.5,0,.5,1]){out+=line(sx(v*maxX),32,sx(v*maxX),236,v===0?'#9db9d6':'#94a9c84b')+text(sx(v*maxX),258,(v*maxX).toFixed(2),v===-1?'start':v===1?'end':'middle');out+=line(48,sy(v*maxY),523,sy(v*maxY),v===0?'#9db9d6':'#94a9c84b')+text(42,sy(v*maxY)+4,(v*maxY).toFixed(1),'end')}
 for(const o of s.rows){const sign=Math.sign(o.dollar)*Math.sign(o[key]),color=sign>0?'#9ad3dd':sign<0?'#e3bc8d':'#e0e5ed';
 out+='<circle data-pair="'+o.date+'" cx="'+sx(o.dollar).toFixed(2)+'" cy="'+sy(o[key]).toFixed(2)+'" r="3.2" fill="'+color+'" opacity=".85"><title>'+o.previous+' → '+o.date+'; '+signed(o.dollar,5)+'%; '+signed(o[key],0)+' bp</title></circle>'}
 $('dollar-scatter').innerHTML=out;
 $('dollar-pairs').innerHTML=[...s.rows].reverse().map(o=>'<tr><td>'+o.previous+'</td><th scope="row">'+o.date+'</th><td>'+o.days+'</td><td>'+o.index.toFixed(4)+'</td><td>'+signed(o.dollar,5)+'</td><td>'+(o[tenor===2?'rate2':'rate10']/100).toFixed(2)+'</td><td>'+signed(o[key],0)+'</td></tr>').join('');
}
for(const id of ['dollar-end','dollar-window','dollar-tenor'])$(id).addEventListener('change',render);
document.addEventListener('market-language',render);render();
