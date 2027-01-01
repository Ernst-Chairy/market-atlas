import {weekly,rowAt,netAt,rounding,directions} from './japan-mof.mjs?v=1fa9fd71bf40';
import {language,translate} from './lang.mjs';
const $=id=>document.getElementById(id);
const names={outward:['居民取得海外证券','Residents acquiring foreign securities'],inward:['非居民取得日本证券','Nonresidents acquiring Japanese securities'],equity_net:['股票及基金份额','Equity and fund shares'],long_net:['中长期债','Long-term debt'],short_net:['短期债','Short-term debt'],total_net:['官方合计','Official total']};
const tr=k=>translate(...names[k]);
const f=n=>n===null?'—':(n>0?'+':'')+(n/10).toLocaleString(language()==='zh'?'zh-CN':'en-US',{minimumFractionDigits:1,maximumFractionDigits:1});
const plain=n=>n===null?'—':(n/10).toLocaleString(language()==='zh'?'zh-CN':'en-US',{minimumFractionDigits:1,maximumFractionDigits:1});
const NS='http://www.w3.org/2000/svg';
function svg(tag,attrs,text){let e=document.createElementNS(NS,tag);for(let [k,v] of Object.entries(attrs))e.setAttribute(k,v);if(text!==undefined)e.textContent=text;return e}
function render(){
 const k=$('mof-asset').value,win=Number($('mof-window').value),a=Number($('mof-a').value),b=Number($('mof-b').value),da=$('mof-direction-a').value,db=$('mof-direction-b').value;
 const av=netAt(a,da,k,win),bv=netAt(b,db,k,win);
 for(const [suffix,idx,d,v] of [['a',a,da,av],['b',b,db,bv]]){
  let r=rowAt(idx,d),el=$('mof-result-'+suffix);el.textContent=f(v);el.title=v===null?'':v+' × 100 million JPY';el.dataset.raw=v??'';
  $('mof-period-'+suffix).textContent=tr(d)+' · '+(v===null?translate('不足完整窗口','Incomplete window'):(weekly[idx-win+1][0]+' → '+r.end));
 }
 $('mof-difference').textContent=da===db&&av!==null&&bv!==null?f(bv-av):'—';
 $('mof-difference-note').textContent=da===db?translate('同方向、同指标、同窗口，B − A','Same direction, measure and window, B − A'):translate('两个方向分开观察，不作净额相减','Separate directions; no subtraction into a net flow');
 const rows=$('mof-ledger').tBodies[0];rows.replaceChildren();
 let ra=rowAt(a,da),rb=rowAt(b,db);
 for(let [name,key] of [[tr('equity_net'),'equity'],[tr('long_net'),'long'],[tr('short_net'),'short']]){
  let r=document.createElement('tr'),h=document.createElement('th');h.scope='row';h.textContent=name;r.append(h);
  for(let o of [ra,rb])for(let type of ['acquisition','disposition','net']){let td=document.createElement('td'),v=o[key+'_'+type];td.textContent=type==='net'?f(v):plain(v);td.title=v+' × 100 million JPY';r.append(td)}rows.append(r);
 }
 for(let [label,key] of [[translate('官方权益＋中长期债小计','Official equity + long-term debt subtotal'),'subtotal_net'],[tr('total_net'),'total_net'],[translate('舍入差：官方合计减三个类别之和','Rounding: official total minus three classes'),'rounding']]){
  let r=document.createElement('tr'),h=document.createElement('th');h.scope='row';h.textContent=label;r.append(h);
  for(let o of [ra,rb]){let td=document.createElement('td');td.colSpan=2;td.textContent='—';r.append(td);td=document.createElement('td');let v=key==='rounding'?rounding(o):o[key];td.textContent=f(v);td.title=v+' × 100 million JPY';r.append(td)}rows.append(r)
 }
 $('mof-table-a').textContent='A · '+ra.start+'–'+ra.end+' · '+tr(da);
 $('mof-table-b').textContent='B · '+rb.start+'–'+rb.end+' · '+tr(db);
 const chart=$('mof-chart');chart.replaceChildren();
 const selected=[...new Set([da,db])],series=selected.map(d=>weekly.map((r,i)=>netAt(i,d,k,win)));
 let max=Math.max(1,...series.flat().filter(x=>x!==null).map(Math.abs));let limit=Math.ceil(max/10000)*10000;
 const W=760,H=255,L=79,R=16,T=12,B=32,X=i=>L+i*(W-L-R)/(weekly.length-1),Y=v=>T+(limit-v)*(H-T-B)/(2*limit);
 chart.setAttribute('viewBox','0 0 '+W+' '+H);chart.setAttribute('aria-label',tr(k)+' · '+win+' '+translate('周 · 十亿日元','weeks · JPY bn'));
 for(let z of [-1,-.5,0,.5,1]){let v=z*limit;chart.append(svg('line',{x1:L,x2:W-R,y1:Y(v),y2:Y(v),class:z===0?'mof-zero':'mof-grid'}),svg('text',{x:L-8,y:Y(v)+4,'text-anchor':'end'},plain(v)))}
 for(let i=0;i<weekly.length;i++)if(i===0||weekly[i][1].slice(0,4)!==weekly[i-1][1].slice(0,4)){chart.append(svg('text',{x:X(i),y:H-8,'text-anchor':i===0?'start':'middle'},weekly[i][1].slice(0,4)))}
 for(let j=0;j<selected.length;j++){const d=selected[j],p=series[j];let run='',last=false;for(let i=0;i<p.length;i++){if(p[i]===null){last=false;continue}run+=(last?' L':' M')+X(i).toFixed(2)+' '+Y(p[i]).toFixed(2);last=true}chart.append(svg('path',{d:run,class:'mof-line '+d,'data-direction':d,fill:'none'}))}
 for(let [i,d,v,label] of [[a,da,av,'A'],[b,db,bv,'B']])if(v!==null){let c=svg('circle',{cx:X(i),cy:Y(v),r:4,class:'mof-point '+d,'data-point':label});c.append(svg('title',{},label+' · '+weekly[i][1]+' · '+f(v)+' JPY bn'));chart.append(c)}
 $('mof-status').textContent=translate('实际公布的259周 · '+win+'周窗口 · 完整观测 '+(260-win)+' 个','259 published weeks · '+win+'-week window · '+(260-win)+' complete observations');
}
for(let id of ['mof-a','mof-b']){
 const s=$(id);weekly.forEach((r,i)=>s.add(new Option(r[0]+' — '+r[1],i)));s.value=String(weekly.length-1)
}
for(let id of ['mof-a','mof-b','mof-direction-a','mof-direction-b','mof-asset','mof-window'])$(id).addEventListener('change',render);
document.addEventListener('market-language',render);render();
