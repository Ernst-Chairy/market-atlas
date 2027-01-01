import {geographicPeriod,locations} from './tic-geography.mjs?v=4c93c525e342';
import {language,translate} from './lang.mjs';
const $=id=>document.getElementById(id);
let selected='13005';
const metrics=['opening','closing','change','net','valuation','residual'];
function money(n,sign=true){return (sign&&n>0?'+':'')+(n/1000).toLocaleString(language()==='zh'?'zh-CN':'en-US',{minimumFractionDigits:3,maximumFractionDigits:3})}
function metricCell(row,key,n){
 const cell=document.createElement('td');cell.dataset.metric=key;
 cell.textContent=money(n,!['opening','closing'].includes(key));
 cell.title=n+' USD million';row.append(cell);
}
function render(){
 const comparison=$('tic-geo-rows'),detail=$('tic-geo-months'),status=$('tic-geo-status'),heading=$('tic-geo-detail-title');
 comparison.replaceChildren();detail.replaceChildren();
 const location=locations.find(r=>r.code===selected);
 heading.textContent=translate(location.zh+' · 逐月账本',location.en+' · monthly ledger');
 const asset=$('tic-asset').value,start=$('tic-start').value,end=$('tic-end').value;
 const label=$('tic-asset').selectedOptions[0]?.textContent;
 try{
  for(const loc of locations){
   const r=geographicPeriod(loc.code,asset,start,end),tr=document.createElement('tr'),th=document.createElement('th'),button=document.createElement('button');
   tr.dataset.location=loc.code;th.scope='row';button.type='button';button.dataset.location=loc.code;button.textContent=translate(loc.zh,loc.en);
   button.setAttribute('aria-pressed',String(loc.code===selected));button.setAttribute('aria-controls','tic-geo-detail');
   button.addEventListener('click',()=>{selected=loc.code;$('tic-geo-detail').open=true;render();comparison.querySelector('button[data-location="'+selected+'"]').focus({preventScroll:true})});
   th.append(button);tr.append(th);
   for(const key of metrics)metricCell(tr,key,r[key]);comparison.append(tr);
   if(loc.code===selected){
    for(const month of r.ledger){
     const row=document.createElement('tr'),date=document.createElement('th');date.scope='row';date.textContent=month.date;row.append(date);
     for(const key of metrics)metricCell(row,key,month[key]);detail.append(row);
    }
   }
  }
  status.textContent=translate(label+' · '+start+' 至 '+end+' · '+detail.children.length+'个月 · 5个报告地',label+' · '+start+' to '+end+' · '+detail.children.length+' month(s) · 5 reporting locations');
  status.dataset.state='valid';
 }catch{
  comparison.replaceChildren();detail.replaceChildren();status.dataset.state='error';
  status.textContent=translate('请在上方选择有效区间与证券类别。','Select a valid period and security class above.');
 }
}
document.addEventListener('tic-period',render);
document.addEventListener('market-language',render);
render();
