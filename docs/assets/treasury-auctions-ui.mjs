import {translate as t,language} from './lang.mjs';
import {byTerm,shares,compare} from './treasury-auctions.mjs';
const $=id=>document.getElementById(id),esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;'),fmt=v=>v===null?'—':(v/1e9).toLocaleString('en-US',{minimumFractionDigits:3,maximumFractionDigits:3});
const signed=(v,d=3)=>v===null?'—':(v>0?'+':v<0?'−':'')+Math.abs(v).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const moneyDelta=n=>n===null?'—':signed(n/1e9);
const category={dealer:['一级交易商','Primary dealers','#aac9e3'],direct:['直接投标人','Direct bidders','#98cfbe'],indirect:['间接投标人','Indirect bidders','#e0b98d']};
const cname=k=>t(category[k][0],category[k][1]);
const term=s=>language()==='zh'?s.replace(/(\d+)-Year/g,'$1年').replace(/ (\d+)-Month/g,'$1个月'):s;
const line=(a,b,c,d,color='#90adc345')=>'<path d="M'+a+' '+b+'L'+c+' '+d+'" stroke="'+color+'" fill="none"/>';
const text=(x,y,s,anchor='middle')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" font-size="12" fill="#dce5f4">'+esc(s)+'</text>';
let selected=[];
function periods(reset=false){
 selected=byTerm($('auction-term').value);
 for(const [key,idx] of [['a',selected.length-2],['b',selected.length-1]]){
  const el=$('auction-'+key),old=el.value;
  el.innerHTML=selected.map((r,i)=>'<option value="'+i+'">'+r.date+' · '+esc(term(r.remaining))+(r.reopening?' · '+t('重开','Reopen'):'')+(r.special?' *':'')+'</option>').reverse().join('');
  el.value=!reset&&old!==''&&Number(old)<selected.length?old:String(idx);
 }
}
const pathFor=r=>'https://www.treasurydirect.gov/instit/annceresult/press/preanre/'+r.date.slice(0,4)+'/'+r.pdf;
function identity(label,r){
 return '<div class="auction-identity" data-period="'+label+'"'+(r.special?' data-special':'')+'><strong>'+label+' · '+r.date+' · '+r.cusip+'</strong><span>'+esc(t('原始期限：','Original: ')+term(r.original)+' · '+t('发售剩余期限：','Offered remaining: ')+term(r.remaining))+'</span><span class="auction-id-note">'+esc((r.reopening?t('重开拍卖','Reopening'):t('新发行','New issue'))+' · '+t('发行日 ','Issue ')+r.issue+' · '+t('到期 ','Maturity ')+r.maturity)+'</span><span class="auction-id-note">'+esc(t('来源记录日 ','Source record date ')+r.recordDate)+'</span><a href="'+pathFor(r)+'">'+esc(t('财政部原始拍卖结果 PDF','Treasury original result PDF'))+'</a></div>';
}
function composition(label,r){
 const p=shares(r),ks=['dealer','direct','indirect'];let x=0,svg='';
 for(const k of ks){svg+='<rect x="'+x+'" width="'+p[k]+'" height="10" fill="'+category[k][2]+'"/>';x+=p[k]}
 return '<div class="auction-share-row" data-period="'+label+'"><strong>'+label+' · '+r.date+'</strong><svg viewBox="0 0 100 10" preserveAspectRatio="none" role="img" aria-label="'+esc(ks.map(k=>cname(k)+' '+p[k].toFixed(2)+'%').join('; '))+'">'+svg+'</svg><ul>'+ks.map(k=>'<li data-category="'+k+'">'+esc(cname(k))+' <output>'+p[k].toFixed(2)+'%</output></li>').join('')+'</ul></div>';
}
function render(){
 const ia=Number($('auction-a').value),ib=Number($('auction-b').value),a=selected[ia],b=selected[ib],v=compare(a,b);if(!v)return;
 $('auction-high').textContent=(b.highYield/1000).toFixed(3)+'%';
 $('auction-yield-change').textContent=t('B−A：','B−A: ')+signed(v.yieldDelta,1)+' bp';
 $('auction-cover').textContent=(b.cover/100).toFixed(2);
 $('auction-cover-change').textContent=t('B−A：','B−A: ')+signed(v.coverDelta,2);
 $('auction-offer').textContent=fmt(b.offering);$('auction-award').textContent=fmt(b.insideDerived);$('auction-offer').title=b.offering+' USD par';$('auction-award').title=b.insideDerived+' USD par';
 $('auction-award-change').textContent=t('B−A：','B−A: ')+moneyDelta(v.insideDelta)+' '+t('十亿美元','USD bn');
 $('auction-coverage').textContent=term(b.original)+' · '+selected.length+' '+t('场真实拍卖','observed auctions')+' · '+selected[0].date+' – '+selected.at(-1).date;
 $('auction-warning').textContent=v.special?t('所选记录含特殊重开：原始5年、剩余2年。数值差仅为两场实际结果之差，不作为同期限可比收益率变化。','Selection includes unusual reopening: original 5Y, remaining 2Y. Differences describe the two actual results only, not a like-maturity yield change.'):
 !v.sameRemaining?t('A与B发售剩余期限不同，差值不是精确相同期限收益率变化。','A and B have different offered remaining terms; changes are not like-for-like maturity moves.'):
 b.original==='5-Year'?t('此原始5年组含一场剩余2年特殊重开，图中以独立空心点表示（不纳入普通期限连接线）。','The original-5Y cohort includes one unusual remaining-2Y reopening, shown as a separate hollow point outside the usual-term line.'):'';
 $('auction-identities').innerHTML=identity('A',a)+identity('B',b);
 $('auction-composition').innerHTML=composition('A',a)+composition('B',b);
 const metric=$('auction-metric').value;
 const descriptor=metric==='shares'?['竞标配售份额 %','Competitive award shares %']:metric==='yield'?['最高中标收益率 %','High yield %']:metric==='cover'?['发布投标倍数','Published bid-to-cover']:['发行额内配售 · 十亿美元','Inside-offering awards · USD bn'];
 $('auction-chart-title').textContent=t(...descriptor);
 const series=metric==='shares'?['dealer','direct','indirect'].map(k=>({key:k,color:category[k][2],label:cname(k),get:r=>shares(r)[k]})):[{key:metric,color:'#b6d4e1',label:t(...descriptor),get:r=>metric==='yield'?r.highYield/1000:metric==='cover'?r.cover/100:r.insideDerived/1e9}];
 $('auction-legend').innerHTML=series.map(s=>'<span><i style="border-color:'+s.color+'"></i>'+esc(s.label)+'</span>').join('')+(selected.some(r=>r.special)?'<span>◇ '+esc(t('特殊剩余期限重开','Unusual remaining-term reopening'))+'</span>':'');
 const vals=selected.flatMap(r=>series.map(s=>s.get(r))),lo=Math.min(0,...vals),hi=metric==='shares'?100:Math.max(0,...vals)*1.06;
 const first=Date.parse(selected[0].date),last=Date.parse(selected.at(-1).date),x=r=>72+(Date.parse(r.date)-first)/(last-first||1)*628,y=n=>250-(n-lo)/(hi-lo||1)*210;
 let out='';for(let i=0;i<=4;i++){const n=lo+(hi-lo)*i/4;out+=line(72,y(n),700,y(n))+text(66,y(n)+4,n.toFixed(metric==='yield'||metric==='cover'?1:0),'end')}
 for(const s of series){
  let d='',previous=null;
  for(const r of selected){
   if(r.special)continue;
   const gap=previous?(Date.parse(r.date)-Date.parse(previous.date))/86400000:Infinity;
   d+=(gap<=45?'L':'M')+x(r).toFixed(2)+' '+y(s.get(r)).toFixed(2);previous=r;
  }
  out+='<path data-series="'+s.key+'" d="'+d+'" fill="none" stroke="'+s.color+'" stroke-width="2"/>';
  for(const r of selected){const title=esc(r.date+' · '+r.cusip+' · '+term(r.remaining)+' · '+s.get(r).toFixed(metric==='yield'?3:2));
   out+=r.special?'<circle data-special="true" cx="'+x(r)+'" cy="'+y(s.get(r))+'" r="5" stroke="#e4bc90" stroke-width="2.5" fill="#15213b"><title>'+title+'</title></circle>':'<circle data-auction-point="true" cx="'+x(r)+'" cy="'+y(s.get(r))+'" r="'+(r===a||r===b?4:2)+'" fill="'+s.color+'"><title>'+title+'</title></circle>';
  }
 }
 for(const r of new Set([a,b]))out+=line(x(r),40,x(r),250,'#c5d3de90');
 if(Math.abs(x(a)-x(b))<32){const center=(x(a)+x(b))/2;out+=text(center,28,a===b?'A=B':'A / B',center>670?'end':center<100?'start':'middle')}
 else for(const [r,l] of [[a,'A'],[b,'B']])out+=text(x(r),28,l,x(r)>670?'end':x(r)<100?'start':'middle');
 [selected[0],selected[Math.floor(selected.length/2)],selected.at(-1)].forEach((r,j)=>out+=text(x(r),273,r.date,['start','middle','end'][j]));
 $('auction-chart').innerHTML=out;
 const fields=[
 ['offering','宣布发行额','Announced offering'],['competitive','发行额内竞标配售小计','Competitive inside subtotal'],['dealer',category.dealer[0],category.dealer[1]],['direct',category.direct[0],category.direct[1]],['indirect',category.indirect[0],category.indirect[1]],
 ['noncompetitive','非竞标配售小计（发行额内）','Noncompetitive inside subtotal'],['fima','其中FIMA（不另加）','Of which FIMA (not additive)'],['insideDerived','发行额内配售（派生）','Inside award (derived)'],['insidePublished','发行额内配售（原字段）','Inside award (published field)'],['soma','发行额外SOMA','Outside SOMA'],['grand','总配售（含SOMA）','Grand award (incl. SOMA)']];
 $('auction-a-head').textContent='A '+a.date;$('auction-b-head').textContent='B '+b.date;
 $('auction-ledger').innerHTML=fields.map(([k,zh,en])=>'<tr data-amount="'+k+'"><th scope="row">'+esc(t(zh,en))+'</th><td title="'+(a[k]===null?'':a[k])+'">'+fmt(a[k])+'</td><td title="'+(b[k]===null?'':b[k])+'">'+fmt(b[k])+'</td><td>'+moneyDelta(a[k]===null||b[k]===null?null:b[k]-a[k])+'</td></tr>').join('');
 $('auction-reconcile').textContent=t('A、B三类竞标之和对竞标小计、以及发行内配售＋SOMA对总配售，原始美元差值均为0。表中总计和组成不能重复相加。','Both A and B: the three competitive awards reconcile to the competitive subtotal, and inside award + SOMA to grand total, with zero original-dollar residual. Do not double-count subtotals and components.');
}
periods(true);render();
$('auction-term').addEventListener('change',()=>{periods(true);render()});
for(const id of ['auction-a','auction-b','auction-metric'])$(id).addEventListener('change',render);
document.addEventListener('market-language',()=>{periods();render()});
