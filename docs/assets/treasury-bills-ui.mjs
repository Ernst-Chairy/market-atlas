import {maturities,dates,series,compare,coverage} from './treasury-bills.mjs?v=49f351212b41';
import {translate as t} from './lang.mjs';
import {bp,pct} from './curves.mjs';
const $=id=>document.getElementById(id),NS='http://www.w3.org/2000/svg';
const keys=['discount','coupon','gap'],colors=['#bdddf7','#e9c8a0','#c9a9ee'];
const lab=()=>[t('银行贴现率','Bank discount'),t('票息等价收益率','Coupon equivalent'),t('等价−贴现','Equivalent minus discount')];
const val=(n,k)=>n===null?'—':k==='gap'?bp(n):pct(n);
function el(s,tag,attrs={},text=''){const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));if(text!=='')n.textContent=text;s.append(n);return n}
function plot(weeks,a,b,gapOnly=false){
 const all=series(weeks),s=$(gapOnly?'bill-gap-chart':'bill-chart'),fields=gapOnly?['gap']:['discount','coupon'];
 s.replaceChildren();
 const nums=all.flatMap(r=>fields.map(k=>r[k])).filter(v=>v!==null);
 if(!nums.length)return;
 const compact=s.clientWidth<600,W=compact?420:635;
 s.setAttribute('viewBox',`0 0 ${W} ${gapOnly?150:245}`);
 const step=gapOnly?10:100,lo=Math.min(0,Math.floor(Math.min(...nums)/step)*step),hi=Math.max(lo+step,Math.ceil(Math.max(...nums)/step)*step),L=compact?63:57,R=W-18,T=14,B=gapOnly?117:210;
 const x=i=>L+(R-L)*i/(all.length-1),y=n=>B-(B-T)*(n-lo)/(hi-lo);
 for(let v=lo;v<=hi;v+=step){el(s,'line',{x1:L,x2:R,y1:y(v),y2:y(v),stroke:v===0?'#d8ba94':'#476380',opacity:v===0?.65:.38,'stroke-dasharray':v===0?'4 4':'none'});el(s,'text',{x:L-7,y:y(v)+4,'text-anchor':'end','font-size':compact?15:12,fill:'#d0deef'},gapOnly?String(v)+' bp':pct(v))}
 for(const k of fields){
  let d='',prev=false;all.forEach((r,i)=>{const v=r[k];if(v===null){prev=false;return}d+=(prev?'L':'M')+x(i).toFixed(2)+' '+y(v).toFixed(2)+' ';prev=true});
  el(s,'path',{d,stroke:colors[keys.indexOf(k)],fill:'none','stroke-width':2,'data-series':k,'stroke-linejoin':'round'});
 }
 all.forEach((r,i)=>{if(i===0||r.date.slice(0,4)!==all[i-1].date.slice(0,4))el(s,'text',{x:x(i),y:B+21,'font-size':compact?15:12,fill:'#d0deef','text-anchor':i===0?'start':'middle'},r.date.slice(0,4))});
 [b,a].forEach((date,j)=>{
  const i=all.findIndex(r=>r.date===date);if(i<0)return;
  el(s,'line',{x1:x(i),x2:x(i),y1:T,y2:B,stroke:j?'#f4eddb':'#a5b7d9','stroke-dasharray':'3 4',opacity:.7});
  for(const k of fields){if(all[i][k]===null)continue;
   const n=el(s,'circle',{cx:x(i),cy:y(all[i][k]),r:j?4.5:3.3,fill:colors[keys.indexOf(k)],stroke:'#10192d','stroke-width':1,'data-marker':j?'A':'B'});
   el(n,'title',{},date+' · '+lab()[keys.indexOf(k)]+': '+val(all[i][k],k));
  }
 });
}
function cell(tr,value){const c=document.createElement('td');c.textContent=value;tr.append(c)}
function render(){
 const a=$('bill-date-a').value,b=$('bill-date-b').value,weeks=Number($('bill-tenor').value),r=compare(a,b,weeks);
 if(!r)return;
 $('bill-observation-date').textContent=a;$('bill-reference-date').textContent=b;
 keys.forEach(k=>{$('bill-'+k).textContent=val(r.first[k],k);$('bill-'+k+'-delta').textContent=t('相较 B：','Versus B: ')+val(r.delta[k],'gap')});
 const meta=coverage(weeks);
 $('bill-coverage').textContent=t(`有效配对 ${meta.count} / ${meta.total} 个公布日 · ${meta.first} 至 ${meta.last} · 差值样本区间 ${bp(meta.min)} 至 ${bp(meta.max)}`,`${meta.count} / ${meta.total} paired published dates · ${meta.first} to ${meta.last} · observed gap range ${bp(meta.min)} to ${bp(meta.max)}`);
 const missing=[['A',r.first],['B',r.second]].filter(([,o])=>o.gap===null).map(([k])=>k);
 $('bill-status').textContent=missing.length?t(`${missing.join(' / ')} 所选日期此期限未公布完整配对，差值不计算。`,`No complete published pair at this maturity on ${missing.join(' / ')}; no gap is calculated.`):t('A、B 同期限均有官方报价；差值单位为基点。','Both A and B have official quotations for this maturity; gaps are in basis points.');
 const body=$('bill-rows');body.replaceChildren();
 for(const m of maturities){
  const o=compare(a,b,m),tr=document.createElement('tr');if(m===weeks)tr.dataset.selected='true';
  const th=document.createElement('th');th.scope='row';th.textContent=t(m+'周',m+' wk');tr.append(th);
  for(const k of keys)cell(tr,val(o.first[k],k));
  for(const k of keys)cell(tr,val(o.second[k],k));
  cell(tr,val(o.delta.gap,'gap'));body.append(tr);
 }
 plot(weeks,a,b);plot(weeks,a,b,true);
}
for(const [id,initial] of [['bill-date-a',dates.at(-1)],['bill-date-b',dates[0]]]){
 const menu=$(id);let year='',group;
 for(const date of dates){if(date.slice(0,4)!==year){year=date.slice(0,4);group=document.createElement('optgroup');group.label=year;menu.append(group)}
  const opt=document.createElement('option');opt.value=date;opt.textContent=date;group.append(opt)}
 menu.value=initial;menu.addEventListener('change',render);
}
$('bill-tenor').addEventListener('change',render);
$('bill-reset').addEventListener('click',()=>{$('bill-date-a').value=dates.at(-1);$('bill-date-b').value=dates[0];$('bill-tenor').value='13';render()});
document.addEventListener('market-language',render);let pending=0;addEventListener('resize',()=>{cancelAnimationFrame(pending);pending=requestAnimationFrame(render)},{passive:true});render();
