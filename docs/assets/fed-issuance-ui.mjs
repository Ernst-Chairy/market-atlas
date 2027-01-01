import {language,translate as t} from './lang.mjs';
import {quarterly,monthly} from './fed-issuance-data.mjs';
const $=id=>document.getElementById(id);
const keys={quarterly:[['净发行','Net issuance','#97cde1'],['总发行','Gross issuance','#96cfb9'],['总退出','Gross retirement','#e1b28e'],['回购','Repurchases','#c3b3ee'],['并购退出','M&A retirement','#dda5b7']],monthly:[['首次公开发行','IPO','#97cde1'],['上市企业新股发行','SEO','#e1b28e']]};
const format=v=>(v/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const diff=v=>v===0?'0.00':(v>0?'+':'−')+format(Math.abs(v));
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;');
function list(){let freq=$('issuance-frequency').value,range=$('issuance-range').value;return (freq==='quarterly'?quarterly:monthly).filter(r=>range==='all'||Number(r[0].slice(0,4))>=(range==='five'?2022:2012))}
function selectPeriods(reset=false){const rows=list();for(const key of ['a','b']){const el=$('issuance-'+key),old=el.value;el.innerHTML=rows.map(r=>'<option>'+r[0]+'</option>').join('');el.value=!reset&&rows.some(r=>r[0]===old)?old:rows[key==='a'?Math.max(0,rows.length-(($('issuance-frequency').value==='quarterly')?5:13)):rows.length-1][0]}}
function render(){
 const freq=$('issuance-frequency').value, rows=list(),labels=keys[freq], a=rows.find(r=>r[0]===$('issuance-a').value),b=rows.find(r=>r[0]===$('issuance-b').value);
 const q=freq==='quarterly',unit=t('十亿美元／'+(q?'季度':'月'),'USD bn / '+(q?'quarter':'month'));
 $('issuance-coverage').textContent=rows[0][0]+' – '+rows.at(-1)[0]+' · '+rows.length+' '+t(q?'季度':'个月',q?'quarters':'months')+' · '+unit;
 $('issuance-focus').innerHTML=labels.map((l,i)=>'<div><small>'+esc(t(l[0],l[1]))+'</small><output>'+format(b[i+1])+'</output><small>'+a[0]+': '+format(a[i+1])+'</small><small class="delta">'+esc(t('B－A：','B − A: '))+diff(b[i+1]-a[i+1])+' '+esc(unit)+'</small></div>').join('');
 $('issuance-chart-label').textContent=t(q?'发行与退出（净发行可为负）':'两类公开发行渠道（非全部发行）',q?'Issuance and retirement (net issuance may be negative)':'Two public issuance channels (not all issuance)')+' · '+unit;
 $('issuance-legend').innerHTML=labels.map(l=>'<span><i style="border-color:'+l[2]+'"></i>'+esc(t(l[0],l[1]))+'</span>').join('');
 let values=rows.flatMap(r=>r.slice(1)),low=Math.min(0,...values)/100,high=Math.max(0,...values)/100; const y=v=>260-(v/100-low)/(high-low||1)*220,x=i=>64+i/(rows.length-1||1)*632;
 let svg='';for(let i=0;i<=4;i++){const v=low+(high-low)*i/4;svg+='<path d="M64 '+y(v*100)+'H696" stroke="#8dadd04b"/><text x="58" y="'+(y(v*100)+4)+'" text-anchor="end" font-size="12" fill="#dce5f4">'+v.toFixed(0)+'</text>'}
 svg+='<path d="M64 '+y(0)+'H696" stroke="#cad9eb" stroke-width="1.4"/>';
 for(let j=0;j<labels.length;j++){svg+='<polyline fill="none" stroke="'+labels[j][2]+'" stroke-width="2" points="'+rows.map((r,i)=>x(i)+','+y(r[j+1])).join(' ')+'"/>';for(const r of [a,b]){const i=rows.indexOf(r);svg+='<circle cx="'+x(i)+'" cy="'+y(r[j+1])+'" r="3.5" fill="'+labels[j][2]+'"><title>'+r[0]+' '+esc(t(labels[j][0],labels[j][1]))+': '+format(r[j+1])+'</title></circle>'}}
 [0,Math.floor((rows.length-1)/2),rows.length-1].forEach((i,j)=>{svg+='<text x="'+x(i)+'" y="285" text-anchor="'+['start','middle','end'][j]+'" fill="#dce5f4" font-size="12">'+rows[i][0]+'</text>'});
 $('issuance-chart').innerHTML=svg;
 $('issuance-head').innerHTML='<tr><th scope="col">'+t('期间','Period')+'</th>'+labels.map(l=>'<th scope="col">'+esc(t(l[0],l[1]))+'</th>').join('')+'</tr>';
 $('issuance-rows').innerHTML=[...rows].reverse().map(r=>'<tr'+(r===a||r===b?' data-selected=""':'')+'><th scope="row">'+r[0]+'</th>'+r.slice(1).map(v=>'<td>'+format(v)+'</td>').join('')+'</tr>').join('');
 $('issuance-reconcile').textContent=q?t('所选B期：净发行－（总发行－总退出）＝','Period B: net − (gross issuance − gross retirement) = ')+diff(b[1]-b[2]+b[3])+t('；总退出－回购－并购＝','; gross retirement − repurchases − M&A = ')+diff(b[3]-b[4]-b[5])+' '+unit+t('（发布舍入误差）。',' (publication rounding).'):t('月度数据仅展示两类公开发行，不是季度总发行的完整分解。','Monthly IPO and SEO are only two public issuance channels, not a full reconciliation to quarterly gross issuance.');
}
selectPeriods(true);render();
$('issuance-frequency').addEventListener('change',()=>{selectPeriods(true);render()});
$('issuance-range').addEventListener('change',()=>{selectPeriods();render()});
for(const x of ['a','b'])$('issuance-'+x).addEventListener('change',render);
document.addEventListener('market-language',render);
