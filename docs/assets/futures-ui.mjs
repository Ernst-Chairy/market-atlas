import {simulate,scenarios} from './futures.mjs';
import {language,translate} from './lang.mjs';
const $=id=>document.getElementById(id);
const fields=['prices','contracts','multiplier','initial','maintenance','cash','side'];
const metrics=['total-pnl','added-cash','final-equity','total-contributed','maintenance-total','owed-cash'];
const num=(c)=>new Intl.NumberFormat(language()==='zh'?'zh-CN':'en-US',{minimumFractionDigits:2,maximumFractionDigits:2}).format(c/100);
function cents(v){
 const s=String(v).trim();if(!/^\d+(?:\.\d{1,2})?$/.test(s))throw Error('money');
 const [a,b='']=s.split('.');const n=Number(a)*100+Number(b.padEnd(2,'0'));
 if(!Number.isSafeInteger(n))throw Error('money');return n;
}
function whole(v){if(!/^\d+$/.test(v))throw Error('integer');return Number(v);}
function get(){
 const p=$('prices').value.trim().split(',').map(cents);
 return {prices:p,contracts:whole($('contracts').value),multiplier:whole($('multiplier').value),initial:cents($('initial').value),maintenance:cents($('maintenance').value),cash_limit:$('cash').value.trim()===''?null:cents($('cash').value),side:$('side').value};
}
function preset(id){
 const s=scenarios.find(x=>x.id===id);if(!s)return;
 $('scenario').value=id;$('prices').value=s.prices.map(x=>x/100).join(', ');
 for(const k of ['contracts','multiplier','side'])$(k).value=s[k];
 for(const k of ['initial','maintenance'])$(k).value=s[k]/100;
 $('cash').value=s.cash_limit===null?'':s.cash_limit/100;
 render();
}
const NS='http://www.w3.org/2000/svg';
function svg(p,tag,attrs,txt=''){
 const e=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));
 if(txt)e.textContent=txt;p.append(e);return e;
}
function chart(r){
 const s=$('margin-chart');s.replaceChildren();
 const left=87,right=500,top=26,bottom=245;
 const values=[0,r.maintenance,...r.rows.flatMap(x=>[x.before,x.equity])];
 let lo=Math.min(...values),hi=Math.max(...values);
 const interval=Math.max(100,10**Math.floor(Math.log10(Math.max(hi-lo,1)/4)));
 const step=([1,2,5,10].find(k=>Math.ceil((hi-lo)/(interval*k))<=5)||10)*interval;
 lo=Math.floor(lo/step)*step;hi=Math.ceil(hi/step)*step;if(lo===hi)hi+=step;
 const x=i=>left+i/(r.rows.length-1)*(right-left),y=v=>bottom-(v-lo)/(hi-lo)*(bottom-top);
 for(let v=lo;v<=hi;v+=step){
  svg(s,'line',{x1:left,y1:y(v),x2:right,y2:y(v),stroke:'#304158'});
  let tick=new Intl.NumberFormat(language()==='zh'?'zh-CN':'en-US',{notation:'compact',maximumFractionDigits:2}).format(v/100);
  svg(s,'text',{x:left-8,y:y(v)+4,fill:'#a7b2c3','text-anchor':'end','font-size':12},tick);
 }
 svg(s,'line',{x1:left,y1:y(r.maintenance),x2:right,y2:y(r.maintenance),stroke:'#eba2a7','stroke-width':2,'stroke-dasharray':'6 4'});
 for(const [key,color,dash] of [['before','#e5bf88','6 4'],['equity','#82c7ac','none']]){
  svg(s,'path',{d:r.rows.map((row,i)=>(i?'L':'M')+x(i)+' '+y(row[key])).join(' '),fill:'none',stroke:color,'stroke-width':2.7,'stroke-dasharray':dash});
  r.rows.forEach((row,i)=>svg(s,'circle',{cx:x(i),cy:y(row[key]),r:3.6,fill:color,stroke:'#111c2d','stroke-width':1}));
 }
 r.rows.forEach((row,i)=>{
  if(row.deposit)svg(s,'line',{x1:x(i),x2:x(i),y1:y(row.before),y2:y(row.equity),stroke:'#82c7ac','stroke-width':2,'stroke-dasharray':'2 2'});
  if(row.failed)svg(s,'circle',{cx:x(i),cy:y(row.before),r:6,fill:'none',stroke:'#eba2a7','stroke-width':2});
  if(i===r.rows.length-1||i===0||i%Math.ceil(r.rows.length/7)===0)svg(s,'text',{x:x(i),y:bottom+22,fill:'#a7b2c3','text-anchor':'middle','font-size':12},'D'+row.day);
 });
 s.setAttribute('aria-label',translate('每日保证金权益、追加前权益及维持保证金。精确数值见下表。','Daily margin equity, pre-deposit equity and maintenance threshold. Exact amounts appear in the ledger.'));
}
function render(){
 let r;try{r=simulate(get())}catch{
  metrics.forEach(id=>$(id).textContent='—');$('margin-chart').replaceChildren();$('margin-rows').replaceChildren();
  $('futures-status').dataset.state='error';$('futures-status').textContent=translate('输入无效：价格为0.01–10,000，1–20期结算，手数1–20，乘数1–1,000；保证金必须为正且维持不超过初始。金额不超过各输入框上限、最多两位小数。','Invalid inputs: settlement prices 0.01–10,000; 1–20 settlement days, 1–20 contracts, multiplier 1–1,000; positive margins with maintenance no higher than initial. Use at most two decimals and stay within the field limits.');return;
 }
 const last=r.rows.at(-1);const owed=last.failed?last.call:0;
 const vals=[r.total_pnl,r.added,r.equity,r.contributed,r.maintenance,owed];
 metrics.forEach((id,i)=>{$(id).textContent=num(vals[i]);$(id).classList.toggle('negative',vals[i]<0||i===5&&vals[i]>0);});
 const status=$('futures-status');status.dataset.state=r.completed?'balanced':'error';
 status.textContent=r.completed
 ?translate('已完成全部结算。累计权益 = 初始投入 + 追加 + 累计损益。','All settlements complete. Equity = initial cash + deposits + cumulative P&L.')
 :translate('D'+last.day+' 资金不足：所需追加 '+num(owed)+' USD，已停止模拟；后续价格不会用于结算。','D'+last.day+' unfunded call of '+num(owed)+' USD. The simulation stopped; later prices are not settled.');
 const tbody=$('margin-rows');tbody.replaceChildren();
 r.rows.forEach(row=>{
  const tr=document.createElement('tr');if(row.failed)tr.className='failed-row';
  for(const a of ['D'+row.day,num(row.price),num(row.pnl),num(row.before),num(row.call),num(row.deposit),num(row.equity),num(row.cumulative_pnl)]){
   const td=document.createElement('td');td.textContent=a;tr.append(td);
  }
  tbody.append(tr);
 });
 chart(r);
}
$('scenario').addEventListener('change',e=>preset(e.target.value));
for(const f of fields)$(f).addEventListener('input',()=>{$('scenario').value='custom';render()});
$('futures-reset').addEventListener('click',()=>preset('recovery'));
document.addEventListener('market-language',render);
preset('recovery');
