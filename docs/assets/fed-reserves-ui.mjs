import {translate as t} from './lang.mjs';
import {rows,bridge} from './fed-reserves.mjs';
const $=id=>document.getElementById(id),fmt=v=>(v/1000).toLocaleString('en-US',{minimumFractionDigits:3,maximumFractionDigits:3}),signed=v=>v===0?'0.000':(v>0?'+':'−')+fmt(Math.abs(v));
const labels={
 supply:['总供应因素','Total supplying factors','#9ad4dd'],absorb:['总吸收因素（不含准备金）','Total absorbing factors, excl. reserves','#e4bc93'],reserve:['准备金余额','Reserve balances','#b7b8f1'],
 currency:['流通中现金','Currency in circulation','#9ad4dd'],tga:['财政部一般账户','Treasury General Account','#e4bc93'],rrp:['全部逆回购','Total reverse repos','#b7b8f1'],other:['其他吸收因素（派生）','Other absorbing factors (derived)','#d0dbe5'],residual:['公布舍入差 e','Publication rounding e','#c0cbd7']};
const label=k=>t(labels[k][0],labels[k][1]), esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;');
const options=rows.map((r,i)=>'<option value="'+i+'">'+r.date+'</option>').reverse().join('');
for(const id of ['reserve-a','reserve-b'])$(id).innerHTML=options;
$('reserve-a').value=String(rows.length-2);$('reserve-b').value=String(rows.length-1);
const line=(a,b,c,d,color='#90adc345')=>'<path d="M'+a+' '+b+'L'+c+' '+d+'" stroke="'+color+'" fill="none"/>';
const text=(x,y,s,anchor='middle')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" font-size="12" fill="#dce5f4">'+esc(s)+'</text>';
function render(){
 const ia=Number($('reserve-a').value),ib=Number($('reserve-b').value),a=rows[ia],b=rows[ib],v=bridge(a,b);
 if(!v)return;
 $('reserve-level').textContent=fmt(b.reserve);$('reserve-change').textContent=signed(v.reserve);$('reserve-supply-change').textContent=signed(v.parts.supply);$('reserve-absorb-change').textContent=signed(v.absorb);
 $('reserve-coverage').textContent='A: '+a.date+' · B: '+b.date+' · '+t('完整历史：261个周三（2022–2026）','Full history: 261 Wednesdays (2022–2026)');
 const component=$('reserve-layer').value==='components',keys=component?['currency','tga','rrp','other']:['supply','absorb','reserve'];
 $('reserve-chart-heading').textContent=t(component?'吸收因素组成（其他为派生余项）':'准备金恒等式历史',component?'Absorbing components (other is derived)':'Reserve identity history')+' · '+t('十亿美元','USD bn');
 $('reserve-legend').innerHTML=keys.map(k=>'<span><i style="border-color:'+labels[k][2]+'"></i>'+esc(label(k))+'</span>').join('');
 const values=rows.flatMap(r=>keys.map(k=>r[k])),lo=Math.min(0,...values)/1000,hi=Math.max(0,...values)/1000,x=i=>72+i/(rows.length-1)*628,y=v=>250-(v/1000-lo)/(hi-lo||1)*210;
 let out='';for(let i=0;i<=4;i++){const n=lo+(hi-lo)*i/4;out+=line(72,y(n*1000),700,y(n*1000))+text(66,y(n*1000)+4,n.toFixed(0),'end')}
 if(lo<0)out+=line(72,y(0),700,y(0),'#d7e1ef');
 for(const k of keys){out+='<polyline data-series="'+k+'" points="'+rows.map((r,i)=>x(i).toFixed(2)+','+y(r[k]).toFixed(2)).join(' ')+'" stroke="'+labels[k][2]+'" stroke-width="2" fill="none"/>';for(const i of [ia,ib])out+='<circle cx="'+x(i)+'" cy="'+y(rows[i][k])+'" r="4" fill="'+labels[k][2]+'"><title>'+rows[i].date+' '+esc(label(k))+': '+fmt(rows[i][k])+'</title></circle>'}
 for(const i of new Set([ia,ib]))out+=line(x(i),40,x(i),250,'#c5d3de90');
 if(Math.abs(x(ia)-x(ib))<32){const center=(x(ia)+x(ib))/2;out+=text(center,28,ia===ib?'A=B':'A / B',center>670?'end':center<100?'start':'middle')}
 else for(const [i,l] of [[ia,'A'],[ib,'B']])out+=text(x(i),28,l,i>rows.length-12?'end':i<12?'start':'middle');
 [0,Math.floor(rows.length/2),rows.length-1].forEach((i,j)=>out+=text(x(i),273,rows[i].date,['start','middle','end'][j]));
 $('reserve-history').innerHTML=out;
 const parts=Object.entries(v.parts),max=Math.max(1,Math.abs(v.reserve),...parts.map(([,n])=>Math.abs(n)));
 $('reserve-bridge-bars').innerHTML=[...parts,['reserve',v.reserve]].map(([k,n])=>{
  const bar=Math.abs(n)/max*125,origin=n<0?130-bar:130,col=n<0?'#e0b28d':n>0?'#9bd6dd':'#a9bccb';
  return '<div class="fed-reserve-bridge-row" data-part="'+k+'"'+(k==='reserve'?' data-total':'')+'><span>'+esc(k==='residual'?t('舍入调整（−Δe）','Rounding adjustment (−Δe)'):label(k))+'</span><svg viewBox="0 0 260 16" preserveAspectRatio="none" aria-hidden="true"><path d="M130 0V16" stroke="#8199aa"/><rect x="'+origin+'" y="2" width="'+bar+'" height="12" fill="'+col+'"/></svg><output>'+signed(n)+'</output></div>'
 }).join('');
 $('reserve-reconciliation').textContent=t('贡献合计 ','Contribution sum ')+signed(v.sum)+' '+t('＝ 实际准备金变化 ','= observed reserve change ')+signed(v.reserve)+' '+t('十亿美元；对账差 ','USD bn; difference ')+v.check+' '+t('百万美元。','USD million.');
 $('reserve-a-head').textContent='A '+a.date;$('reserve-b-head').textContent='B '+b.date;
 $('reserve-ledger').innerHTML=['supply','absorb','reserve','currency','tga','rrp','other','residual'].map(k=>'<tr data-level="'+k+'"><th scope="row">'+esc(label(k))+'</th><td>'+fmt(a[k])+'</td><td>'+fmt(b[k])+'</td><td>'+signed(b[k]-a[k])+'</td></tr>').join('');
}
for(const id of ['reserve-a','reserve-b','reserve-layer'])$(id).addEventListener('change',render);
for(const [id,count] of [['reserve-last-week',1],['reserve-year',52],['reserve-full',rows.length-1]])$(id).addEventListener('click',()=>{$('reserve-b').value=String(rows.length-1);$('reserve-a').value=String(rows.length-1-count);render()});
document.addEventListener('market-language',render);render();
