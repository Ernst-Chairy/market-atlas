import {cases,fields,reconcile,bridge,format} from './flows.mjs';
import {translate as t} from './lang.mjs';
const e=id=>document.getElementById(id);
const names={start:['期初资产','Opening assets'],end:['期末资产','Closing assets'],flow:['净资金流','Net flow'],valuation:['估值变动','Valuation'],other:['其他变动','Other'],residual:['未调和差额','Residual']};
const shortNames={start:['期初','Open'],end:['期末','Close'],flow:['净流','Flow'],valuation:['估值','Value'],other:['其他','Other'],residual:['差额','Gap']};
const ns='http://www.w3.org/2000/svg';
function svg(tag,attrs,text=''){const el=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);if(text)el.textContent=text;return el}
function draw(result){
 const chart=e('bridge');chart.replaceChildren();
 const bars=bridge(result);
 if(!bars){chart.append(svg('text',{x:220,y:100,'text-anchor':'middle',fill:'#a7b2c3','font-size':14},t('缺少必要数据，暂不绘图','Chart unavailable: missing inputs')));return}
 const values=bars.flatMap(b=>[b.from,b.to,0]);
 const lo=Math.min(...values),hi=Math.max(...values);const span=Math.max(100,hi-lo);
 const y=n=>177-(n-lo)/span*145;
 const size=420/bars.length;
 chart.append(svg('line',{x1:10,x2:430,y1:y(0),y2:y(0),stroke:'#53647a','stroke-dasharray':'3 4'}));
 let previous=null;
 bars.forEach((b,i)=>{
   const x=10+size*i+size*.18,w=size*.64;
   if(previous)chart.append(svg('line',{x1:previous.x,x2:x,y1:y(previous.to),y2:y(previous.to),stroke:'#647489','stroke-dasharray':'2 3'}));
   const total=b.key==='start'||b.key==='end',h=Math.max(2,Math.abs(y(b.from)-y(b.to)));
   const color=total?'#7898bb':b.key==='residual'?'#d694ba':b.value<0?'#de929b':'#73bda2';
   const rect=svg('rect',{x,y:Math.min(y(b.from),y(b.to)),width:w,height:h,rx:3,fill:color});
   rect.append(svg('title',{},t(...names[b.key])+': '+format(b.value,!total)));chart.append(rect);
   const label=format(b.value,!total);
   chart.append(svg('text',{x:x+w/2,y:Math.max(12,Math.min(y(b.from),y(b.to))-7),'text-anchor':'middle',fill:'#e6eaf0','font-size':label.length>11?9:12},label));
   chart.append(svg('text',{x:x+w/2,y:199,'text-anchor':'middle',fill:'#a7b2c3','font-size':11},t(...shortNames[b.key])));
   previous={x:x+w,to:b.to};
 });
}
function update(){
 const status=e('status'), chart=e('bridge');let r;
 try{r=reconcile(Object.fromEntries(fields.map(k=>[k,e(k).value])));}
 catch(err){
   status.dataset.state='error';status.textContent=err.message==='assets'?t('资产规模不可为负。','Asset balances cannot be negative.'):t('请输入最多两位小数且绝对值不超过十亿的数字；未知值留空。','Use numbers with at most two decimal places and an absolute value up to one billion; leave unknowns blank.');
   for(const k of ['change','net','gap']){e(k).textContent='—';e(k).className=''}chart.replaceChildren();return;
 }
 for(const [k,v] of [['change',r.change],['net',r.v.flow],['gap',r.residual]]){
  e(k).textContent=format(v,true);e(k).className=(v===null||v===0)?'':k==='gap'?'negative':v>0?'positive':'negative';
 }
 let detail=r.state==='balanced'?t('已调和：五项金额闭合。','Balanced: the five observations reconcile.')
 :r.state==='missing'?t('信息不足：缺失项未视为零，不能计算差额。','Incomplete: missing values are not zero, so the residual is unknown.')
 :t('未调和：差额 '+format(r.residual,true)+' 不应被自动归为资金流。','Unreconciled: the '+format(r.residual,true)+' residual must not be attributed to flows.');
 if(r.direction==='outflow'&&r.change>0)detail+=' '+t('虽然资产规模增长，资金仍然净流出。','Assets rose even though investor money left.');
 if(r.direction==='inflow'&&r.change<0)detail+=' '+t('虽然存在净申购，资产规模仍下降。','Net subscriptions were positive even as assets fell.');
 if(r.expected!==null&&r.expected<0)detail+=' '+t('隐含期末规模为负，请核查口径。','Implied closing assets are negative; check the inputs.');
 status.dataset.state=r.state;status.textContent=detail;draw(r);
}
function load(id){const c=cases.find(c=>c.id===id);for(const k of fields)e(k).value=c[k];update()}
for(const k of fields)e(k).addEventListener('input',()=>{e('scenario').value='custom';update()});
e('scenario').addEventListener('change',()=>{if(e('scenario').value!=='custom')load(e('scenario').value)});
document.addEventListener('market-language',update);
load('rising');
