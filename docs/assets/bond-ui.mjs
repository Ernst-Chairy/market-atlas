import { priceBond,defaultBond } from './bonds.mjs';
import { translate } from './lang.mjs';
const $=id=>document.getElementById(id);
const ids={face:'face',coupon:'coupon',years:'maturity',frequency:'frequency',yieldPct:'yield',shockBps:'shock'};
const ns='http://www.w3.org/2000/svg';
const f=n=>n.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const signed=n=>(n>0?'+':'')+f(Math.abs(n)<1e-10?0:n)+'%';
function node(type,attrs,txt){
 const n=document.createElementNS(ns,type);for(const[k,v] of Object.entries(attrs))n.setAttribute(k,v);if(txt!=null)n.textContent=txt;return n;
}
function current(){
 const o={};
 for(const [key,id] of Object.entries(ids)){const s=$(id).value.trim();if(s==='')throw new RangeError('missing');o[key]=Number(s)}
 return o;
}
function chart(params,selected){
 const svg=$('bond-curve');svg.replaceChildren();
 const samples=Array.from({length:25},(_,i)=>{
   const shock=-300+i*25;return {shock,...priceBond({...params,shockBps:shock})};
 });
 const ext=samples.flatMap(v=>[v.exact,v.linear,v.quadratic]);
 const maxAbs=Math.max(.1,...ext.map(Math.abs)),step=maxAbs>=1?5:.1,bound=Math.ceil(maxAbs/step)*step;
 const lo=-bound,span=2*bound;
 const x=v=>68+(v+300)/600*326,y=v=>168-(v-lo)/span*140;
 for(let i=0;i<5;i++){const v=lo+span*i/4;svg.append(node('line',{x1:68,x2:394,y1:y(v),y2:y(v),stroke:'#29394e'}),node('text',{x:61,y:y(v)+4,'text-anchor':'end',fill:'#a7b2c3','font-size':11},v.toFixed(1)+'%'))}
 svg.append(node('line',{x1:68,x2:394,y1:y(0),y2:y(0),stroke:'#64758c','stroke-dasharray':'3 3'}));
 for(const shock of [-300,-150,0,150,300]){
   svg.append(node('text',{x:x(shock),y:188,'text-anchor':'middle',fill:'#a7b2c3','font-size':12},String(shock)));
 }
 svg.append(node('text',{x:231,y:209,'text-anchor':'middle',fill:'#a7b2c3','font-size':12},translate('收益率变动（基点）','Yield shock (bp)')));
 for(const [k,color,dash] of [['linear','#9daaca','5 5'],['quadratic','#e5bf88','3 3'],['exact','#82c7ac','']]){
  const path=samples.map((v,i)=>(i?'L':'M')+x(v.shock).toFixed(2)+' '+y(v[k]).toFixed(2)).join(' ');
  svg.append(node('path',{d:path,fill:'none',stroke:color,'stroke-width':k==='exact'?3:2,'stroke-dasharray':dash,'stroke-linejoin':'round'}));
 }
 svg.append(node('line',{x1:x(selected.shockBps),x2:x(selected.shockBps),y1:28,y2:168,stroke:'#d2d9bb','stroke-dasharray':'3 4'}),
  node('circle',{cx:x(selected.shockBps),cy:y(selected.exact),r:4.5,fill:'#82c7ac',stroke:'#102030'}));
 svg.setAttribute('aria-label',translate('完整重估曲线、久期线性和久期凸性近似；当前收益率变动 '+selected.shockBps+' 基点，价格变化 '+signed(selected.exact),'Exact repricing, duration and duration-convexity estimates; selected shock '+selected.shockBps+' bp, price change '+signed(selected.exact)));
}
function cashRows(rows){
 const body=$('bond-cashflows');body.replaceChildren();
 for(const row of rows){const tr=document.createElement('tr');for(const v of [String(row.period),f(row.years),f(row.cash),f(row.pv)]){const td=document.createElement('td');td.textContent=v;tr.append(td)}body.append(tr)}
}
function render(){
 try {
  const params=current(),r=priceBond(params);
  for(const [id,num] of [['price',r.price],['macaulay',r.macaulay],['modified',r.modified],['convexity',r.convexity],['dv01',r.dv01],['shock-price',r.shocked],['period-coupon',r.periodCoupon]])$(id).textContent=f(num);
  $('exact').textContent=signed(r.exact);$('linear').textContent=signed(r.linear);$('quadratic').textContent=signed(r.quadratic);
  $('shock-label').textContent=(r.shockBps>0?'+':'')+r.shockBps+' bp';$('yield-after').textContent=f(r.yieldAfter)+'%';
  $('bond-message').textContent=translate('结算日恰逢付息日，未含应计利息；假设固定现金流、同一收益率曲线。','Valued on a coupon date, with no accrued interest; all promised cash flows discounted at the same yield.');
  $('bond-message').dataset.state='ok';chart(params,r);cashRows(r.rows);$('flow-count').textContent=translate('全部 '+r.rows.length+' 期现金流','All '+r.rows.length+' cash flows');
 }catch{
  for(const id of ['price','macaulay','modified','convexity','dv01','shock-price','exact','linear','quadratic','period-coupon','yield-after','flow-count'])$(id).textContent='—';
  $('shock-label').textContent=$('shock').value+' bp';$('bond-curve').replaceChildren();$('bond-cashflows').replaceChildren();
  $('bond-message').textContent=translate('请按输入框范围填写有效数据。空值不是零。','Enter valid values within the stated ranges. Blank is not zero.');
  $('bond-message').dataset.state='error';
 }
}
function preset(o){for(const[key,id] of Object.entries(ids))$(id).value=o[key];render()}
for(const id of Object.values(ids))$(id).addEventListener('input',render);
$('reset-bond').addEventListener('click',()=>preset(defaultBond));
$('zero-bond').addEventListener('click',()=>preset({...defaultBond,coupon:0,years:10}));
$('long-bond').addEventListener('click',()=>preset({...defaultBond,years:10}));
document.addEventListener('market-language',render);preset(defaultBond);
