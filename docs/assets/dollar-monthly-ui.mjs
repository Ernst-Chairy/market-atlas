import {translate as t} from './lang.mjs';
import {observations,groups,defaultStart,comparison,window,sharedAxis} from './dollar-monthly.mjs?v=fce502c1e26b';
const $=id=>document.getElementById(id),last=observations.length-1;
const base=$('fx-month-base'),end=$('fx-month-end'),inspect=$('fx-month-inspect');
const option=(row,i)=>'<option value="'+i+'">'+row[0]+'</option>';
base.innerHTML=observations.slice(0,-1).map(option).join('');
end.innerHTML=observations.map(option).slice(1).join('');
base.value=String(defaultStart);end.value=String(last);inspect.value=String(last);
const colors=['#a7d9cf','#e6bc83','#d3a6cd'],dashes=['','7 4','2.5 4'];
const names=[['广义','Broad'],['发达经济体（AFE）','Advanced (AFE)'],['新兴经济体（EME）','Emerging (EME)']];
const signed=v=>(v>0?'+':'')+v.toFixed(2)+'%';
const num=v=>v.toFixed(4);
function draw(target,rows,axis,focus,offset){
 const X=47,R=523,T=22,B=234;
 const x=i=>X+i/(rows.length-1)*(R-X),y=v=>B-(v-axis.min)/(axis.max-axis.min)*(B-T);
 let out='';
 const text=(x,y,txt,anchor='middle')=>'<text x="'+x+'" y="'+y+'" font-size="12" text-anchor="'+anchor+'" fill="#e5d8c7">'+txt+'</text>';
 for(const tick of axis.ticks){
  const Y=y(tick);out+='<path d="M'+X+' '+Y+'H'+R+'" stroke="'+(tick===100?'#ddc4a3':'#8494ad52')+'" stroke-width="'+(tick===100?1.4:1)+'" fill="none"/>'+text(X-5,Y+4,Number(tick.toFixed(4)),'end');
 }
 // A base line always remains legible even when the nice tick step omits 100.
 if(!axis.ticks.includes(100))out+='<path d="M'+X+' '+y(100)+'H'+R+'" stroke="#ddc4a3" stroke-width="1.4" stroke-dasharray="4 3"/>';
 for(const i of [...new Set([0,Math.floor((rows.length-1)/2),rows.length-1])])out+=text(x(i),258,rows[i].date,i===0?'start':i===rows.length-1?'end':'middle');
 for(let g=0;g<3;g++){
  const pts=rows.map((r,i)=>(i?'L':'M')+x(i).toFixed(2)+' '+y(r.values[offset+g]).toFixed(2)).join('');
  out+='<path data-fx-series="'+groups[g]+'" d="'+pts+'" fill="none" stroke="'+colors[g]+'" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="'+dashes[g]+'"/>';
 }
 const I=focus-rows[0].index,selected=rows[I];
 out+='<path d="M'+x(I)+' '+T+'V'+B+'" data-fx-guide stroke="#eee1c0" stroke-width="1.2" stroke-dasharray="3 3"/>';
 for(let g=0;g<3;g++){
  const value=selected.values[offset+g];
  out+='<circle data-fx-point="'+groups[g]+'" data-fx-value="'+value.toFixed(8)+'" cx="'+x(I)+'" cy="'+y(value)+'" r="4.1" fill="'+colors[g]+'" stroke="#172235" stroke-width="1.1"><title>'+t(...names[g])+' · '+selected.date+' · '+value.toFixed(2)+'</title></circle>';
 }
 target.innerHTML=out;
 target.dataset.yMin=axis.min;target.dataset.yMax=axis.max;
}
function setControls(focusToEnd){
 const a=Number(base.value),b=Number(end.value);
 for(const opt of base.options)opt.disabled=Number(opt.value)>=b;
 for(const opt of end.options)opt.disabled=Number(opt.value)<=a;
 inspect.min=String(a);inspect.max=String(b);
 const i=Number(inspect.value);
 inspect.value=String(focusToEnd?b:Math.max(a,Math.min(b,i)));
}
function render(){
 const a=Number(base.value),b=Number(end.value),i=Number(inspect.value);
 const rows=window(a,b),r=comparison(a,i);if(!rows||!r)return;
 const axis=sharedAxis(rows);
 $('fx-month-coverage').textContent=observations[a][0]+' → '+observations[b][0]+' · '+rows.length+' '+t('个已公布月份','published months')+' · '+t('基月','Base')+' = 100';
 $('fx-month-inspect-label').textContent=observations[i][0];
 inspect.setAttribute('aria-valuetext',observations[i][0]);
 $('fx-month-ledger').innerHTML=r.map((v,g)=>'<tr data-fx-group="'+v.group+'"><th scope="row">'+t(...names[g])+'</th><td data-fx-field="nominal">'+num(v.nominal)+'</td><td data-fx-field="nominal-change">'+signed(v.nominalChange)+'</td><td data-fx-field="real">'+num(v.real)+'</td><td data-fx-field="real-change">'+signed(v.realChange)+'</td></tr>').join('');
 const closing=comparison(a,b);
 $('fx-month-end-summary').innerHTML=closing.map((v,g)=>'<div class="fx-current"><h4>'+t(...names[g])+'</h4><dl><div><dt>'+t('名义','Nominal')+'</dt><dd data-fx-end="'+v.group+'-nominal">'+signed(v.nominalChange)+'</dd></div><div><dt>'+t('实际','Real')+'</dt><dd data-fx-end="'+v.group+'-real">'+signed(v.realChange)+'</dd></div></dl></div>').join('');
 draw($('fx-month-nominal-chart'),rows,axis,i,0);draw($('fx-month-real-chart'),rows,axis,i,3);
}
for(const e of [base,end])e.addEventListener('change',()=>{setControls(true);render()});
inspect.addEventListener('input',render);
$('fx-month-full').addEventListener('click',()=>{base.value='0';end.value=String(last);setControls(true);render()});
$('fx-month-reset').addEventListener('click',()=>{base.value=String(defaultStart);end.value=String(last);setControls(true);render()});
document.addEventListener('market-language',render);
setControls(true);render();

$('fx-month-interactive').hidden=false;
