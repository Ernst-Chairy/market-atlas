import {translate as t} from './lang.mjs';
import {rows,bridge} from './fed-reserves.mjs';
const $=id=>document.getElementById(id),fmt=v=>(v/1000).toLocaleString('en-US',{minimumFractionDigits:3,maximumFractionDigits:3}).replace('-','−'),signed=v=>v===0?'0.000':(v>0?'+':'−')+fmt(Math.abs(v)),rawSigned=v=>v===0?'0':(v>0?'+':'−')+Math.abs(v).toLocaleString('en-US');
const labels={
 supply:['总供应因素','Total supplying factors','#9ad4dd'],absorb:['总吸收因素（不含准备金）','Total absorbing factors, excl. reserves','#e4bc93'],reserve:['准备金余额','Reserve balances','#b7b8f1'],
 currency:['流通中现金','Currency in circulation','#9ad4dd'],tga:['财政部一般账户','Treasury General Account','#e4bc93'],rrp:['全部逆回购','Total reverse repos','#b7b8f1'],other:['其他吸收因素（派生）','Other absorbing factors (derived)','#d0dbe5'],residual:['公布舍入差 e','Publication rounding e','#c0cbd7']};
const dash={supply:'none',absorb:'6 4',reserve:'2 3',currency:'none',tga:'6 4',rrp:'2 3',other:'9 3 2 3'};
const label=k=>t(labels[k][0],labels[k][1]), esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const options=rows.map((r,i)=>'<option value="'+i+'">'+r.date+'</option>').reverse().join('');
for(const id of ['reserve-a','reserve-b'])$(id).innerHTML=options;
$('reserve-a').value=String(rows.length-2);$('reserve-b').value=String(rows.length-1);
const small=matchMedia('(max-width:680px)');let active='tga';
const line=(a,b,c,d,color='#90adc345',extra='')=>'<path d="M'+a+' '+b+'L'+c+' '+d+'" stroke="'+color+'" fill="none" '+extra+'/>';
const text=(x,y,s,anchor='middle')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" font-size="12" fill="#dce5f4">'+esc(s)+'</text>';
const dates=()=>[rows[Number($('reserve-a').value)],rows[Number($('reserve-b').value)]];
function renderInspector(){
 const [a,b]=dates(),v=bridge(a,b);if(!v)return;
 const k=active,delta=b[k]-a[k],contribution=k==='reserve'?v.reserve:v.parts[k];
 $('reserve-inspector-title').textContent=label(k);$('reserve-inspector-a-date').textContent=a.date;$('reserve-inspector-b-date').textContent=b.date;
 $('reserve-inspector-a').textContent=fmt(a[k]);$('reserve-inspector-b').textContent=fmt(b[k]);$('reserve-inspector-delta').textContent=signed(delta);$('reserve-inspector-contribution').textContent=signed(contribution);
 $('reserve-inspector-raw').textContent=t('原始百万美元：','Original USD million: ')+rawSigned(delta)+' → '+rawSigned(contribution);
 const explanation={supply:t('供应因素用 +ΔS：原余额变动与会计贡献同号。','Supply enters as +ΔS: its raw stock change and accounting contribution have the same sign.'),currency:t('流通中现金属于吸收因素，用 −ΔC：原余额增加记为负贡献，减少记为正贡献。','Currency in circulation is an absorbing factor; use −ΔC. A stock increase contributes negatively, a decrease positively.'),tga:t('财政部一般账户属于吸收因素，用 −ΔT：原余额变动在恒等式中取反，不代表资金交易。','The Treasury General Account is an absorbing factor; use −ΔT. Reverse its stock change in the identity, not a cash-flow measure.'),rrp:t('全部逆回购属于吸收因素，用 −ΔP：包括外国官方与其他类别，不等于隔夜逆回购设施。','Total reverse repos are absorbing factors; use −ΔP. They include foreign official and other categories, not only the overnight reverse-repo facility.'),other:t('O = D−C−T−P，是有符号的派生余项（非单独公布统计）。用 −ΔO，不另把总吸收D相加。','O = D−C−T−P is a signed derived remainder, not a separately published series. Use −ΔO; do not add aggregate absorption D again.'),residual:t('e = S−D−R，是原公布值的舍入残差而非资产或交易。用 −Δe，并保留原始±百万美元，不填平。','e = S−D−R is the residual of published levels, not an asset or transaction. Use −Δe; preserve actual signed USD-million residuals.'),reserve:t('准备金变动 ΔR 是会计桥结果（六个贡献项之和），不可再次计入贡献。','Reserve change ΔR is the bridge result (sum of the six contributions), not an additional contribution.')};
 $('reserve-inspector-note').textContent=explanation[k];
 for(const button of $('reserve-bridge-bars').querySelectorAll('button'))button.setAttribute('aria-pressed',String(button.closest('[data-part]').dataset.part===active));
}
function render(){
 const ia=Number($('reserve-a').value),ib=Number($('reserve-b').value),a=rows[ia],b=rows[ib],v=bridge(a,b);if(!v)return;
 $('reserve-level').textContent=fmt(b.reserve);$('reserve-change').textContent=signed(v.reserve);$('reserve-supply-change').textContent=signed(v.parts.supply);$('reserve-absorb-change').textContent=signed(v.absorb);
 $('reserve-coverage').textContent='A: '+a.date+' · B: '+b.date+' · '+t('完整历史：261个周三（2022–2026）','Full history: 261 Wednesdays (2022–2026)');
 for(const [prefix,r] of [['a',a],['b',b]]){
  $('reserve-identity-'+prefix+'-date').textContent=r.date;
  for(const k of ['supply','absorb','residual','reserve'])$('reserve-identity-'+prefix+'-'+k).textContent=k==='residual'?signed(r[k]):fmt(r[k]);
  $('reserve-identity-'+prefix+'-em').textContent=rawSigned(r.residual)+' '+t('百万美元','USD m');
 }
 const component=$('reserve-layer').value==='components',keys=component?['currency','tga','rrp','other']:['supply','absorb','reserve'];
 $('reserve-chart-heading').textContent=t(component?'吸收因素组成（其他为派生余项）':'准备金恒等式历史',component?'Absorbing components (other is derived)':'Reserve identity history')+' · '+t('十亿美元','USD bn');
 $('reserve-legend').innerHTML=keys.map(k=>'<span><i class="reserve-trace-'+k+'" style="--trace:'+labels[k][2]+'"></i>'+esc(label(k))+'</span>').join('');
 const values=rows.flatMap(r=>keys.map(k=>r[k])),lo=Math.min(0,...values)/1000,hi=Math.max(0,...values)/1000,width=small.matches?360:720,L=small.matches?51:72,R=width-19,T=40,B=250,x=i=>L+i/(rows.length-1)*(R-L),y=v=>B-(v/1000-lo)/(hi-lo||1)*(B-T);
 let out='';for(let i=0;i<=4;i++){const n=lo+(hi-lo)*i/4;out+=line(L,y(n*1000),R,y(n*1000))+text(L-6,y(n*1000)+4,n.toFixed(0),'end')}
 if(lo<0)out+=line(L,y(0),R,y(0),'#d7e1ef');
 for(const i of new Set([ia,ib]))out+=line(x(i),T,x(i),B,'#c5d3de90','stroke-dasharray="3 4" data-selected-date="'+rows[i].date+'"');
 if(Math.abs(x(ia)-x(ib))<37){const center=(x(ia)+x(ib))/2;out+=text(center,28,ia===ib?'A=B':'A / B',center>R-28?'end':center<L+28?'start':'middle')}
 else for(const [i,l] of [[ia,'A'],[ib,'B']])out+=text(x(i),28,l,i>rows.length-12?'end':i<12?'start':'middle');
 for(const k of keys){
  out+='<polyline data-series="'+k+'" points="'+rows.map((r,i)=>x(i).toFixed(2)+','+y(r[k]).toFixed(2)).join(' ')+'" stroke="'+labels[k][2]+'" stroke-width="2" stroke-dasharray="'+dash[k]+'" fill="none"/>';
  for(const i of new Set([ia,ib]))out+='<circle data-period="'+(i===ib?'B':'A')+'" cx="'+x(i)+'" cy="'+y(rows[i][k])+'" r="4" fill="'+(i===ib?labels[k][2]:'#12213a')+'" stroke="'+labels[k][2]+'" stroke-width="1.5"><title>'+rows[i].date+' '+esc(label(k))+': '+fmt(rows[i][k])+' USD bn</title></circle>';
 }
 [0,Math.floor(rows.length/2),rows.length-1].forEach((i,j)=>out+=text(x(i),273,small.matches?rows[i].date.slice(0,4):rows[i].date,['start','middle','end'][j]));
 $('reserve-history').setAttribute('viewBox','0 0 '+width+' 295');$('reserve-history').innerHTML=out;
 const parts=Object.entries(v.parts),max=Math.max(1,Math.abs(v.reserve),...parts.map(([,n])=>Math.abs(n)));
 $('reserve-bridge-bars').innerHTML=[...parts,['reserve',v.reserve]].map(([k,n])=>{
  const bar=Math.abs(n)/max*125,origin=n<0?130-bar:130,col=n<0?'#e0b28d':n>0?'#9bd6dd':'#a9bccb';
  return '<div class="fed-reserve-bridge-row" data-part="'+k+'" data-direction="'+(n<0?'negative':n>0?'positive':'zero')+'"'+(k==='reserve'?' data-total':'')+'><button type="button" aria-pressed="'+String(active===k)+'">'+esc(k==='residual'?t('舍入调整（−Δe）','Rounding adjustment (−Δe)'):label(k))+'</button><svg viewBox="0 0 260 16" preserveAspectRatio="none" aria-hidden="true"><path d="M130 0V16" stroke="#8199aa"/><rect x="'+origin+'" y="2" width="'+bar+'" height="12" fill="'+col+'"/></svg><output>'+signed(n)+'</output></div>'
 }).join('');
 $('reserve-reconciliation').textContent=t('贡献合计 ','Contribution sum ')+signed(v.sum)+' '+t('＝ 实际准备金变化 ','= observed reserve change ')+signed(v.reserve)+' '+t('十亿美元；对账差 ','USD bn; difference ')+v.check+' '+t('百万美元。','USD million.');
 $('reserve-a-head').textContent='A '+a.date;$('reserve-b-head').textContent='B '+b.date;
 $('reserve-ledger').innerHTML=['supply','absorb','reserve','currency','tga','rrp','other','residual'].map(k=>'<tr data-level="'+k+'"><th scope="row">'+esc(label(k))+'</th><td><span class="reserve-mobile-label" aria-hidden="true">A '+a.date+'</span><span>'+fmt(a[k])+'</span></td><td><span class="reserve-mobile-label" aria-hidden="true">B '+b.date+'</span><span>'+fmt(b[k])+'</span></td><td><span class="reserve-mobile-label" aria-hidden="true">'+t('变动 B−A','Change B−A')+'</span><span>'+signed(b[k]-a[k])+'</span></td></tr>').join('');
 renderInspector();
}
for(const id of ['reserve-a','reserve-b','reserve-layer'])$(id).addEventListener('change',render);
for(const [id,count] of [['reserve-last-week',1],['reserve-year',52],['reserve-full',rows.length-1]])$(id).addEventListener('click',()=>{$('reserve-b').value=String(rows.length-1);$('reserve-a').value=String(rows.length-1-count);render()});
$('reserve-bridge-bars').addEventListener('click',e=>{const button=e.target.closest('button');if(!button)return;active=button.closest('[data-part]').dataset.part;renderInspector()});
small.addEventListener('change',render);document.addEventListener('market-language',render);
for(const el of document.querySelectorAll('#fed-reserve-study [data-reserve-live]'))el.hidden=false;
render();
