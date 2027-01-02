import {tradeMonths,history,values,observe,format,signed} from './census-trade.mjs?v=04cd2223ca48';
import {translate as t} from './lang.mjs';
const $=id=>document.getElementById(id),month=$('trade-month'),mode=$('trade-mode'),chart=$('trade-chart'),ns='http://www.w3.org/2000/svg',small=matchMedia('(max-width:680px)');
let lens='current';const lensButtons=[...document.querySelectorAll('#census-trade-study [data-trade-lens]')];
history.forEach((row,i)=>{const o=document.createElement('option');o.value=String(i);o.textContent=row[0];month.append(o)});
const draw=(tag,attrs={},txt='')=>{const el=document.createElementNS(ns,tag);Object.entries(attrs).forEach(([k,v])=>el.setAttribute(k,String(v)));el.textContent=txt;chart.append(el);return el};
function render(){
 const i=Number(month.value),m=mode.value,v=observe(i,m);if(!v)return;
 const previousDate=tradeMonths[i+11][0],priorDate=tradeMonths[i][0],rollingFrom=tradeMonths[i+1][0];
 for(const [j,k] of ['total','goods','services'].entries()){
  for(const [field,fn] of [['current',format],['previous',format],['prior',format],['mom',signed],['delta',signed],['rolling',format]])$('trade-'+field+'-'+k).textContent=fn(v[field]?.[j]??null);
 }
 $('trade-rounding').textContent=format(v.rounding);$('trade-delta-rounding').textContent=signed(v.deltaRounding);$('trade-mom-rounding').textContent=signed(v.momRounding);
 $('trade-state').textContent=v.current?t('已公布观测 · '+v.date,'Published observation · '+v.date):t('尚未公布 · '+v.date+'；不计算变化或滚动值','Unpublished · '+v.date+'; no changes or rolling value');
 $('trade-state').dataset.state=v.current?'published':'missing';
 for(const [k,x] of [['current',v.date],['previous',previousDate],['mom',previousDate+' → '+v.date],['prior',priorDate],['delta',priorDate+' → '+v.date],['rolling',rollingFrom+' → '+v.date]])$('trade-period-'+k).textContent=x;
 $('trade-rolling-state').textContent=v.rolling?t('范围：'+rollingFrom+' 至 '+v.date+' · 12个已公布连续月','Window: '+rollingFrom+' to '+v.date+' · 12 consecutive published months'):t('范围：'+rollingFrom+' 至 '+v.date+' · 含未公布月份，滚动合计不可算','Window: '+rollingFrom+' to '+v.date+' · includes an unpublished month; rolling total unavailable');
 const title={balance:t('贸易差额','Trade balance'),exports:t('出口','Exports'),imports:t('进口','Imports')}[m];
 const label={current:t('当月原值','Published month'),mom:t('环比金额变化','Month-on-month amount change'),delta:t('同比金额变化','Year-on-year amount change')}[lens];
 const refIndex=lens==='mom'?i-1:lens==='delta'?i-12:null,refDate=lens==='mom'?previousDate:lens==='delta'?priorDate:null;
 const sel=lens==='current'?v.current:lens==='mom'?v.mom:v.delta,resid=lens==='current'?v.rounding:lens==='mom'?v.momRounding:v.deltaRounding,fn=lens==='current'?format:signed;
 for(const button of lensButtons)button.setAttribute('aria-pressed',String(button.dataset.tradeLens===lens));
 $('trade-lens-heading').textContent=title+' · '+label;
 $('trade-lens-period').textContent=refDate?refDate+' → '+v.date:v.date;
 $('trade-lens-total-label').textContent=lens==='current'?t('公布总计','Reported total'):t('总计金额变化（派生）','Total amount change (derived)');
 $('trade-lens-residual-label').textContent=lens==='current'?t('公布舍入项（派生）','Publication residual (derived)'):t('舍入项变化（派生）','Change in residual (derived)');
 for(const [k,n] of [['goods',sel?.[1]],['services',sel?.[2]],['residual',resid],['total',sel?.[0]]]){
  const e=$('trade-lens-'+k);e.textContent=fn(n??null);e.dataset.sign=n===null||n===undefined?'missing':n<0?'negative':n>0?'positive':'zero';
 }
 const refValues=lens==='mom'?v.previous:lens==='delta'?v.prior:null;
 $('trade-lens-reference').textContent=refDate?t('本期总计：','Current total: ')+format(v.current?.[0]??null)+' · '+t('参照期总计：','Reference total: ')+format(refValues?.[0]??null):t('当期总计为单独公布值，保留商品与服务之和之外的公布舍入差。','The current total is separately reported; the publication residual beyond goods plus services is retained.');
 $('trade-lens-check').textContent=sel?t('精确百万美元对账：商品 + 服务 + 公布舍入项 − 总计 = ','Exact USD-million reconciliation: goods + services + publication residual − total = ')+format(sel[1]+sel[2]+resid-sel[0]):t('当期尚未公布，不能计算此项；未公布值不视作零。','The current month is unpublished; this reading cannot be calculated. Unpublished values are not zero.');
 $('trade-caption').textContent=title+' · '+t('十亿美元 · 2026年11、12月未公布，折线留空','USD billions · Nov and Dec 2026 unpublished; chart gaps');
 $('trade-chart-reference').textContent=refDate?refDate+' · '+(refIndex<0?t('2021年原值作为参照，位于图示2022–2026范围外。','The 2021 source reference is outside the plotted 2022–2026 window.'):refValues?t('参照月为空心圆，本期实心；若本期未公布则不绘比较点。','Reference month is a hollow circle, current filled; no comparison markers if current is unpublished.'):t('参照月未公布，不画参照点。','Reference month is unpublished; no reference marker.')):t('实心圆为已公布本期。','Filled circles mark the published current month.');
 chart.replaceChildren();
 const vals=history.map(r=>values(r,m)?.map(x=>x/1000)??null),flat=vals.filter(Boolean).flat();
 let low=Math.min(0,...flat),high=Math.max(0,...flat);
 const raw=(high-low)/5,exp=10**Math.floor(Math.log10(raw||1)),step=([1,2,5,10].find(x=>x*exp>=raw)||10)*exp;
 low=Math.floor(low/step)*step;high=Math.ceil(high/step)*step;
 const W=small.matches?360:700,H=265,L=small.matches?49:67,R=W-20,T=28,B=222,x=n=>L+(R-L)*n/(history.length-1),y=n=>B-(B-T)*(n-low)/(high-low);chart.setAttribute('viewBox',`0 0 ${W} ${H}`);
 for(let n=low;n<=high;n+=step){draw('line',{x1:L,x2:R,y1:y(n),y2:y(n),stroke:n===0?'#e0cfbb':'#a7b7cd45'});draw('text',{x:L-7,y:y(n)+4,'text-anchor':'end',fill:'#dce5ef','font-size':12},String(n))}
 const half=(R-L)/(history.length-1)/2;
 history.forEach((r,n)=>{
  if(r[0].endsWith('-01')&&(!small.matches||['2022','2024','2026'].includes(r[0].slice(0,4))))draw('text',{x:x(n),y:245,'text-anchor':n?'middle':'start','font-size':12,fill:'#dce5ef'},r[0].slice(0,4));
  if(vals[n]===null){const left=Math.max(L,x(n)-half),right=Math.min(R,x(n)+half);draw('rect',{x:left,y:T,width:Math.max(1,right-left),height:B-T,fill:'#d9b99148','data-gap':r[0]})}
 });
 if(refIndex!==null&&refIndex>=0&&v.current&&refValues)draw('line',{x1:x(refIndex),x2:x(refIndex),y1:T,y2:B,stroke:'#a8cfe7','stroke-dasharray':'2 5','data-reference':refDate});
 draw('line',{x1:x(i),x2:x(i),y1:T,y2:B,stroke:'#e3caa6','stroke-dasharray':'4 4','data-selected':v.date});
 const colors=['#e6dfd5','#dfb28b','#a8cfe7'];
 for(let k=0;k<3;k++){
  let path='',running=false;
  vals.forEach((r,n)=>{if(!r){running=false;return}path+=(running?'L':'M')+x(n).toFixed(2)+' '+y(r[k]).toFixed(2)+' ';running=true});
  draw('path',{d:path.trim(),fill:'none',stroke:colors[k],'stroke-width':2,'stroke-dasharray':['none','6 3','2 3'][k],'data-series':k});
  if(v.current){const c=draw('circle',{cx:x(i),cy:y(v.current[k]/1000),r:4,fill:colors[k],'data-period':'current'});const tip=document.createElementNS(ns,'title');tip.textContent=v.date+' · '+format(v.current[k])+' USD mn';c.append(tip);
   if(refIndex!==null&&refIndex>=0&&refValues){const r=draw('circle',{cx:x(refIndex),cy:y(refValues[k]/1000),r:4,fill:'#182b42',stroke:colors[k],'stroke-width':1.5,'data-period':'reference'});const tip=document.createElementNS(ns,'title');tip.textContent=refDate+' · '+format(refValues[k])+' USD mn';r.append(tip)}
  }
 }
}
function reset(){month.value='57';mode.value='balance';lens='current';render();}
month.addEventListener('change',render);mode.addEventListener('change',render);$('trade-reset').addEventListener('click',reset);document.addEventListener('market-language',render);small.addEventListener('change',render);for(const button of lensButtons)button.addEventListener('click',()=>{lens=button.dataset.tradeLens;render()});
for(const el of document.querySelectorAll('#census-trade-study [data-trade-live]'))el.hidden=false;
reset();
