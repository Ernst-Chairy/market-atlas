import {compare,scenarios} from './equities.mjs';
import {language,translate} from './lang.mjs';
const $=id=>document.getElementById(id);
const keys=['price','cash','reinvest'],fields=['price','dividend','split_new','split_old'];
const n=v=>{const [a,b='1']=String(v).split('/');return Number(a)/Number(b)};
function formatted(v,scale=1,digits=2){
 const value=n(v)/scale;return new Intl.NumberFormat(language()==='zh'?'zh-CN':'en-US',{maximumFractionDigits:digits,minimumFractionDigits:digits===2?2:0,notation:Math.abs(value)>=1e12?'scientific':'standard'}).format(value);
}
function pct(v){const x=n(v)*100;return (x>0?'+':'')+formatted(x,1,2)+'%'}
function cents(s){if(!/^\d+(?:\.\d{1,2})?$/.test(s))throw Error('money');const [a,b='']=s.split('.');return Number(a)*100+Number(b.padEnd(2,'0'))}
function int(s){if(!/^\d+$/.test(s))throw Error('integer');return Number(s)}
function sampleRow(row,i){
 const tr=document.createElement('tr'),day=document.createElement('th');day.scope='row';day.textContent='D'+i;tr.append(day);
 for(const key of fields){
  const money=key==='price'||key==='dividend',td=document.createElement('td'),input=document.createElement('input');
  input.type='number';input.inputMode=money?'decimal':'numeric';input.step=money?'.01':'1';input.min=money?(key==='price'?'.01':'0'):'1';input.max=money?'10000':'100';
  input.value=String(row[key]/(money?100:1));input.dataset.field=key;
  input.disabled=i===0&&key!=='price';td.append(input);tr.append(td);
 }
 $('equity-inputs').append(tr);
}
function relabel(){
 const labels={price:['收盘价（美元）','Closing price (USD)'],dividend:['每股股息（美元）','Dividend per share (USD)'],split_new:['拆股新股数','Split new shares'],split_old:['拆股旧股数','Split old shares']};
 [...$('equity-inputs').rows].forEach((r,i)=>r.querySelectorAll('input').forEach(e=>{e.setAttribute('aria-label','D'+i+' '+translate(...labels[e.dataset.field]))}));
 $('add-session').disabled=$('equity-inputs').rows.length>=21;
 $('remove-session').disabled=$('equity-inputs').rows.length<=2;
}
function get(){return {initial_shares:int($('initial-shares').value),rows:[...$('equity-inputs').rows].map(tr=>Object.fromEntries([...tr.querySelectorAll('input')].map(el=>[el.dataset.field,el.dataset.field==='price'||el.dataset.field==='dividend'?cents(el.value):int(el.value)])))}}
function preset(id){
 const p=scenarios.find(s=>s.id===id);if(!p)return;
 $('scenario').value=id;$('initial-shares').value=p.initial_shares;$('equity-inputs').replaceChildren();p.rows.forEach(sampleRow);relabel();render();
}
const NS='http://www.w3.org/2000/svg';
function svg(p,tag,attrs,txt=''){const e=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));if(txt)e.textContent=txt;p.append(e);return e}
function chart(r){
 const s=$('equity-chart');s.replaceChildren();
 const left=90,right=500,top=26,bottom=243,vals=r.rows.flatMap(row=>keys.map(k=>100*n(row[k+'_return'])));
 let lo=Math.min(0,...vals),hi=Math.max(0,...vals);if(hi===lo){hi=1;lo=-1}
 const unit=10**Math.floor(Math.log10((hi-lo)/4)),step=([1,2,5,10].find(a=>(hi-lo)/(a*unit)<=4)||10)*unit;
 lo=Math.floor(lo/step)*step;hi=Math.ceil(hi/step)*step;
 const x=i=>left+i/(r.rows.length-1)*(right-left),y=v=>bottom-(v-lo)/(hi-lo)*(bottom-top);
 for(let i=0;i<=Math.round((hi-lo)/step);i++){
  const v=lo+i*step;svg(s,'line',{x1:left,y1:y(v),x2:right,y2:y(v),stroke:v===0?'#79879b':'#304158'});
  svg(s,'text',{x:left-8,y:y(v)+4,fill:'#a7b2c3','text-anchor':'end','font-size':12},formatted(v,1,2)+'%');
 }
 for(const [key,color,dash] of [['price','#9daaca','6 4'],['cash','#e5bf88','2 4'],['reinvest','#82c7ac','none']]){
  const points=r.rows.map((row,i)=>[x(i),y(100*n(row[key+'_return']))]);
  svg(s,'path',{d:points.map(([a,b],i)=>(i?'L':'M')+a+' '+b).join(' '),fill:'none',stroke:color,'stroke-width':2.6,'stroke-dasharray':dash});
  points.forEach(([a,b])=>svg(s,'circle',{cx:a,cy:b,r:3,fill:color,stroke:'#111c2d','stroke-width':1}));
 }
 r.rows.forEach((row,i)=>{if(i===0||i===r.rows.length-1||i%Math.ceil(r.rows.length/7)===0)svg(s,'text',{x:x(i),y:bottom+22,fill:'#a7b2c3','text-anchor':'middle','font-size':12},'D'+row.day)});
 s.setAttribute('aria-label',translate('三条累计回报路径；数值见账本。','Three cumulative return paths; values are provided in the ledger.'));
}
function render(){
 const status=$('equity-status');let r;
 try{r=compare(get())}catch{
  keys.forEach(k=>{$(k+'-return').textContent='—';$(k+'-value').textContent='—'});
  $('equity-chart').replaceChildren();$('equity-rows').replaceChildren();
  status.dataset.state='error';status.textContent=translate('输入无效：请检查股数、价格、每股股息、拆股比例和小数位。空白不会视为零。','Invalid input. Check shares, prices, dividends, split ratio and decimal places. Blank values are never treated as zero.');return;
 }
 const last=r.rows.at(-1);
 for(const k of keys){
  const a=$(k+'-return'),b=$(k+'-value');a.textContent=pct(last[k+'_return']);a.title=last[k+'_return'];a.classList.toggle('negative',n(last[k+'_return'])<0);a.classList.toggle('positive',n(last[k+'_return'])>0);
  b.textContent='$'+formatted(last[k+'_value'],100);b.title=last[k+'_value']+' cents';
 }
 status.dataset.state='balanced';status.textContent=translate('共同起点：$'+formatted(r.opening,100)+'。拆股调整持股数，股息按拆后股数计算。','Common opening capital: $'+formatted(r.opening,100)+'. Splits adjust shares; dividends use the post-split count.');
 $('equity-rows').replaceChildren();
 for(const row of r.rows){
  const tr=document.createElement('tr'), values=[['D'+row.day,''],[formatted(row.price,100),row.price+' cents'],[row.split,row.split],[formatted(row.shares,1,6),row.shares],[formatted(row.cash_payment,100),row.cash_payment+' cents'],[formatted(row.cash,100),row.cash+' cents'],[formatted(row.reinvest_shares,1,6),row.reinvest_shares],...keys.map(k=>[formatted(row[k+'_value'],100),row[k+'_value']+' cents'])];
  for(const [value,exact] of values){const td=document.createElement('td');td.textContent=value;if(exact)td.title=exact;tr.append(td)}$('equity-rows').append(tr);
 }
 chart(r);
}
function custom(){$('scenario').value='custom';render()}
$('initial-shares').addEventListener('input',custom);
$('equity-inputs').addEventListener('input',custom);
$('scenario').addEventListener('change',e=>preset(e.target.value));
$('add-session').addEventListener('click',()=>{const rows=$('equity-inputs').rows;if(rows.length>=21)return;const p=rows[rows.length-1].querySelector('[data-field=price]').value;sampleRow({price:/^\d+(?:\.\d{1,2})?$/.test(p)?cents(p):10000,dividend:0,split_new:1,split_old:1},rows.length);relabel();custom()});
$('remove-session').addEventListener('click',()=>{const rows=$('equity-inputs').rows;if(rows.length<=2)return;rows[rows.length-1].remove();relabel();custom()});
$('equity-reset').addEventListener('click',()=>preset('split-dividend'));
document.addEventListener('market-language',()=>{relabel();render()});
preset('split-dividend');
