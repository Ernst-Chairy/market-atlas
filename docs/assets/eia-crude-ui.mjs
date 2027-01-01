import {translate as t} from './lang.mjs';
import {stocks,compare,composition,prior52} from './eia-crude.mjs';
const $=id=>document.getElementById(id),fmt=v=>(v/1000).toLocaleString('en-US',{minimumFractionDigits:3,maximumFractionDigits:3}),signed=v=>v===0?'0.000':(v>0?'+':'−')+fmt(Math.abs(v)),pct=n=>n.toFixed(2)+'%';
const keys=['total','commercial','spr'],labels={total:['总原油库存','Total crude','#d1e1ed'],commercial:['商业原油','Commercial crude','#8ecedc'],spr:['战略储备','SPR','#dfba92']};
const label=k=>t(labels[k][0],labels[k][1]),esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;');
const options=stocks.map((r,i)=>'<option value="'+i+'">'+r.date+'</option>').reverse().join('');
for(const x of ['a','b'])$('crude-'+x).innerHTML=options;
$('crude-a').value=String(stocks.length-2);$('crude-b').value=String(stocks.length-1);
const line=(a,b,c,d,color='#90adc345')=>'<path d="M'+a+' '+b+'L'+c+' '+d+'" stroke="'+color+'" fill="none"/>';
const text=(x,y,s,anchor='middle')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" font-size="12" fill="#dce5f4">'+esc(s)+'</text>';
function render(){
 const ia=Number($('crude-a').value),ib=Number($('crude-b').value),a=stocks[ia],b=stocks[ib],v=compare(a,b);if(!v)return;
 $('crude-metrics').innerHTML=keys.map(k=>'<div data-stock="'+k+'"><small>'+esc(label(k))+' · B</small><output>'+fmt(b[k])+'</output><small>'+t('百万桶','million barrels')+'</small><small class="crude-delta">'+t('B−A：','B−A: ')+signed(v[k])+'</small></div>').join('');
 $('crude-coverage').textContent='A: '+a.date+' · B: '+b.date+' · '+t('历史：260个周五（2022–2026）','History: 260 Fridays (2022–2026)');
 const change=$('crude-view').value==='change',values=stocks.map((r,i)=>change?(i?compare(stocks[i-1],r):null):r);
 const ns=values.filter(Boolean).flatMap(r=>keys.map(k=>r[k])),lo=Math.min(0,...ns)/1000,hi=Math.max(0,...ns)/1000,x=i=>72+i/(stocks.length-1)*628,y=n=>250-(n/1000-lo)/(hi-lo||1)*210;
 $('crude-chart-title').textContent=t(change?'相邻周库存变化':'周五原油库存',change?'Weekly stock changes':'Friday crude stock levels')+' · '+t('百万桶','million barrels');
 let out='';for(let i=0;i<=4;i++){const n=lo+(hi-lo)*i/4;out+=line(72,y(n*1000),700,y(n*1000))+text(66,y(n*1000)+4,n.toFixed(0),'end')}
 if(lo<0)out+=line(72,y(0),700,y(0),'#e1eaf3');
 for(const k of keys){out+='<polyline data-series="'+k+'" points="'+values.map((r,i)=>r===null?'':x(i).toFixed(2)+','+y(r[k]).toFixed(2)).filter(Boolean).join(' ')+'" stroke="'+labels[k][2]+'" stroke-width="2" fill="none"/>';
 for(const i of new Set([ia,ib])){const r=values[i];if(r!==null)out+='<circle cx="'+x(i)+'" cy="'+y(r[k])+'" r="4" fill="'+labels[k][2]+'"><title>'+stocks[i].date+' '+esc(label(k))+': '+fmt(r[k])+'</title></circle>'}}
 for(const i of new Set([ia,ib]))out+=line(x(i),40,x(i),250,'#c5d3de90');
 if(Math.abs(x(ia)-x(ib))<32){const center=(x(ia)+x(ib))/2;out+=text(center,28,ia===ib?'A=B':'A / B',center>670?'end':center<100?'start':'middle')}
 else for(const [i,l] of [[ia,'A'],[ib,'B']])out+=text(x(i),28,l,i>stocks.length-12?'end':i<12?'start':'middle');
 [0,Math.floor(stocks.length/2),stocks.length-1].forEach((i,j)=>out+=text(x(i),273,stocks[i].date,['start','middle','end'][j]));
 $('crude-history').innerHTML=out;
 $('crude-composition').innerHTML=[['A',a],['B',b]].map(([l,r])=>{const p=composition(r);return '<div class="eia-crude-composition-row" data-period="'+l+'"><div><strong>'+l+' · '+r.date+'</strong><span>'+pct(p.commercial)+' / '+pct(p.spr)+'</span></div><svg viewBox="0 0 100 10" preserveAspectRatio="none" role="img" aria-label="'+esc(label('commercial'))+' '+pct(p.commercial)+'; '+esc(label('spr'))+' '+pct(p.spr)+'"><rect width="'+p.commercial+'" height="10" fill="#8ecedc"/><rect x="'+p.commercial+'" width="'+p.spr+'" height="10" fill="#dfba92"/></svg><div><span>'+esc(label('commercial'))+' '+fmt(r.commercial)+'</span><span>'+esc(label('spr'))+' '+fmt(r.spr)+'</span></div></div>'}).join('');
 const ref=prior52(ib);$('crude-reference-date').textContent=ref?ref.reference.date+' → '+b.date+' · '+t('百万桶','million barrels'):t('该B期之前没有覆盖52周前的观察。','The reference 52 weeks before this B date is outside coverage.');
 $('crude-reference-values').innerHTML=keys.map(k=>'<div data-reference="'+k+'"><small>'+esc(label(k))+'</small><output>'+(ref?signed(ref.change[k]):'—')+'</output></div>').join('');
 $('crude-a-head').textContent='A '+a.date;$('crude-b-head').textContent='B '+b.date;
 $('crude-ledger').innerHTML=keys.map(k=>'<tr data-level="'+k+'"><th scope="row">'+esc(label(k))+'</th><td>'+fmt(a[k])+'</td><td>'+fmt(b[k])+'</td><td>'+signed(v[k])+'</td></tr>').join('');
 $('crude-reconcile').textContent=t('变化对账：商业变化＋SPR变化＝总变化；差值 ','Change identity: commercial + SPR = total; difference ')+v.residual+' '+t('千桶。','thousand barrels.');
}
for(const id of ['crude-a','crude-b','crude-view'])$(id).addEventListener('change',render);
for(const [id,count] of [['crude-latest',1],['crude-52',52],['crude-full',stocks.length-1]])$(id).addEventListener('click',()=>{$('crude-b').value=String(stocks.length-1);$('crude-a').value=String(stocks.length-1-count);render()});
document.addEventListener('market-language',render);render();
