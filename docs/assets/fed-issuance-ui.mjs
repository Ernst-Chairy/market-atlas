import {language,translate as t} from './lang.mjs';
import {quarterly,monthly} from './fed-issuance-data.mjs';
const $=id=>document.getElementById(id);
const keys={quarterly:[['净发行','Net issuance','#97cde1'],['总发行','Gross issuance','#96cfb9'],['总退出','Gross retirement','#e1b28e'],['回购','Repurchases','#c3b3ee'],['并购退出','M&A retirement','#dda5b7']],monthly:[['首次公开发行','IPO','#97cde1'],['上市企业新股发行','SEO','#e1b28e']]};
const styles=['','8 3','3 3','10 3 2 3','2 4'];
const ink=['#204d69','#397155','#98552a','#684e90','#9b345b'];
const format=v=>(v/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const diff=v=>v===0?'0.00':(v>0?'+':'−')+format(Math.abs(v));
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;');
function list(){let freq=$('issuance-frequency').value,range=$('issuance-range').value;return (freq==='quarterly'?quarterly:monthly).filter(r=>range==='all'||Number(r[0].slice(0,4))>=(range==='five'?2022:2012))}
function selectPeriods(reset=false){const rows=list();for(const key of ['a','b']){const el=$('issuance-'+key),old=el.value;el.innerHTML=rows.map(r=>'<option>'+r[0]+'</option>').join('');el.value=!reset&&rows.some(r=>r[0]===old)?old:rows[key==='a'?Math.max(0,rows.length-(($('issuance-frequency').value==='quarterly')?5:13)):rows.length-1][0]}}
function render(){
 const freq=$('issuance-frequency').value, rows=list(),labels=keys[freq], a=rows.find(r=>r[0]===$('issuance-a').value),b=rows.find(r=>r[0]===$('issuance-b').value);
 const q=freq==='quarterly',unit=t('十亿美元／'+(q?'季度':'月'),'USD bn / '+(q?'quarter':'month'));
 $('issuance-coverage').textContent=rows[0][0]+' – '+rows.at(-1)[0]+' · '+rows.length+' '+t(q?'季度':'个月',q?'quarters':'months')+' · '+unit;
 const name=i=>esc(t(labels[i][0],labels[i][1]));
 // Both A and B use a single scale, comparable across the selected history.
 const max=Math.max(1,...rows.flatMap(r=>q?[r[2],r[3]]:[r[1],r[2]]));
 const bar=(v,c)=>'<span class="issuance-bar"><i style="width:'+Math.max(0,v/max*100)+'%;background:'+c+'"></i></span>';
 $('issuance-balance').innerHTML=[a,b].map((r,j)=>'<article class="issuance-balance-page"><h3>'+['A','B'][j]+' · '+r[0]+'</h3>'+(q?'<div class="issuance-net"><small>'+name(0)+'</small><strong>'+format(r[1])+'</strong></div><div class="issuance-side"><span>'+name(1)+'</span><b>'+format(r[2])+'</b>'+bar(r[2],'#7bc1a7')+'</div><div class="issuance-side"><span>'+name(2)+'</span><b>'+format(r[3])+'</b>'+bar(r[3],'#d9a57e')+'</div>':labels.map((l,i)=>'<div class="issuance-side"><span>'+name(i)+'</span><b>'+format(r[i+1])+'</b>'+bar(r[i+1],i?'#d9a57e':'#8fcbe1')+'</div>').join(''))+'</article>').join('')+'<p class="issuance-scale">'+esc(t('共用尺度上限：','Common scale ceiling: '))+format(max)+' '+esc(unit)+'</p>';
 $('issuance-focus').innerHTML='<table><thead><tr><th scope="col">'+t('项目','Account')+'</th><th scope="col">A</th><th scope="col">B</th><th scope="col">B − A</th></tr></thead><tbody>'+labels.map((l,i)=>'<tr><th scope="row">'+name(i)+'</th><td>'+format(a[i+1])+'</td><td><output>'+format(b[i+1])+'</output></td><td class="delta">'+diff(b[i+1]-a[i+1])+'</td></tr>').join('')+'</tbody></table>';
 $('issuance-chart-label').textContent=t(q?'发行与退出（净发行可为负）':'两类公开发行渠道（非全部发行）',q?'Issuance and retirement (net issuance may be negative)':'Two public issuance channels (not all issuance)')+' · '+unit;
 $('issuance-legend').innerHTML=labels.map((l,i)=>'<span><svg viewBox="0 0 32 12" width="32" height="12" aria-hidden="true"><path d="M0 6H32" stroke="'+l[2]+'" stroke-width="2.5" stroke-dasharray="'+styles[i]+'"/></svg>'+name(i)+'</span>').join('');
 const chart=$('issuance-chart'),w=Math.max(240,Math.round(chart.getBoundingClientRect().width)),h=w<600?320:350,left=47,right=w-14,bottom=h-38;
 chart.setAttribute('viewBox','0 0 '+w+' '+h);
 let values=rows.flatMap(r=>r.slice(1)),low=Math.min(0,...values)/100,high=Math.max(0,...values)/100; const y=v=>bottom-(v/100-low)/(high-low||1)*(bottom-30),x=i=>left+i/(rows.length-1||1)*(right-left);
 let svg='';for(let i=0;i<=4;i++){const v=low+(high-low)*i/4;svg+='<path d="M'+left+' '+y(v*100)+'H'+right+'" stroke="#9d988e" opacity=".5"/><text x="'+(left-6)+'" y="'+(y(v*100)+4)+'" text-anchor="end" font-size="12" fill="#403f3a">'+v.toFixed(0)+'</text>'}
 svg+='<path d="M'+left+' '+y(0)+'H'+right+'" stroke="#575a55" stroke-width="1.4"/>';
 for(const [j,r] of [a,b].entries()){const xx=x(rows.indexOf(r));svg+='<path d="M'+xx+' 24V'+bottom+'" stroke="#625748" stroke-dasharray="4 3" opacity=".75"/><text x="'+Math.max(left+7,Math.min(right-7,xx))+'" y="'+(j?26:13)+'" font-size="12" font-weight="700" text-anchor="middle" fill="#51463a">'+(j?'B':'A')+'</text>';}
 for(let j=0;j<labels.length;j++){svg+='<polyline fill="none" stroke="'+ink[j]+'" stroke-width="'+(j===0?2.3:1.6)+'" stroke-dasharray="'+styles[j]+'" points="'+rows.map((r,i)=>x(i)+','+y(r[j+1])).join(' ')+'"/>';for(const r of [a,b]){const i=rows.indexOf(r);svg+='<circle cx="'+x(i)+'" cy="'+y(r[j+1])+'" r="3" stroke="'+ink[j]+'" fill="#f1e8d7"><title>'+r[0]+' '+name(j)+': '+format(r[j+1])+'</title></circle>'}}
 [0,Math.floor((rows.length-1)/2),rows.length-1].forEach((i,j)=>{svg+='<text x="'+x(i)+'" y="'+(h-14)+'" text-anchor="'+['start','middle','end'][j]+'" fill="#403f3a" font-size="12">'+(!q&&w<500?rows[i][0].slice(0,7):rows[i][0])+'</text>'});
 chart.innerHTML=svg;
 $('issuance-head').innerHTML='<tr role="row"><th role="columnheader" scope="col">'+t('期间','Period')+'</th>'+labels.map((l,i)=>'<th role="columnheader" scope="col">'+name(i)+'</th>').join('')+'</tr>';
 $('issuance-rows').innerHTML=[...rows].reverse().map(r=>'<tr role="row"'+(r===a||r===b?' data-selected=""':'')+'><th role="rowheader" scope="row">'+r[0]+'</th>'+r.slice(1).map((v,i)=>'<td role="cell"><span class="issuance-field" aria-hidden="true">'+name(i)+'</span><span>'+format(v)+'</span></td>').join('')+'</tr>').join('');
 $('issuance-reconcile').textContent=q?t('所选B期：净发行－（总发行－总退出）＝','Period B: net − (gross issuance − gross retirement) = ')+diff(b[1]-b[2]+b[3])+t('；总退出－回购－并购＝','; gross retirement − repurchases − M&A = ')+diff(b[3]-b[4]-b[5])+' '+unit+t('（发布舍入误差）。',' (publication rounding).'):t('月度数据仅展示两类公开发行，不是季度总发行的完整分解。','Monthly IPO and SEO are only two public issuance channels, not a full reconciliation to quarterly gross issuance.');
}
selectPeriods(true);render();
$('issuance-frequency').addEventListener('change',()=>{selectPeriods(true);render()});
$('issuance-range').addEventListener('change',()=>{selectPeriods();render()});
for(const x of ['a','b'])$('issuance-'+x).addEventListener('change',render);
document.addEventListener('market-language',render);

let redraw,lastWidth=0;new ResizeObserver(([entry])=>{const width=entry.contentRect.width;if(width===lastWidth)return;lastWidth=width;clearTimeout(redraw);redraw=setTimeout(render,80)}).observe($('issuance-study'));
