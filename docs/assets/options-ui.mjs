import {options,cents,scenarios} from './options.mjs';
import {translate} from './lang.mjs';
const $=k=>document.getElementById('opt-'+k),ids=['spot','strike','call','put','mult'];
const outputs=['call-net','put-net','call-intrinsic','put-intrinsic','call-cost','put-cost','call-value','put-value','call-be','put-be','call-state','put-state'];
const ns='http://www.w3.org/2000/svg',fmt=(v,sign=false)=>(v<0?'−':sign&&v>0?'+':'')+'$'+(Math.abs(v)/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
function node(parent,tag,attrs,text=''){const e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));if(text)e.textContent=text;parent.append(e);return e}
function chart(v,p){
 const [spot,k,c,q]=v,svg=$('chart');svg.replaceChildren();
 const hi=Math.max(100,Math.ceil(Math.max(spot*1.12,(k+c)*1.15,k*1.6)/100)*100);
 const f=s=>Math.max(s-k,0)-c,g=s=>Math.max(k-s,0)-q;
 const low=Math.min(-c,-q,-1),high=Math.max(f(hi),g(0),1),pad=(high-low)*.09;
 const l=77,r=542,t=22,b=268,x=s=>l+(r-l)*s/hi,y=val=>b-(b-t)*(val-low+pad)/(high-low+2*pad);
 const axis=n=>{const sign=n<0?'−':'';return sign+'$'+(Math.abs(n)/100).toLocaleString('en-US',{maximumFractionDigits:1})};
 for(let i=0;i<=4;i++){const val=low+(high-low)*i/4;node(svg,'line',{x1:l,y1:y(val),x2:r,y2:y(val),stroke:'#304158'});node(svg,'text',{x:l-7,y:y(val)+4,'text-anchor':'end',fill:'#a7b2c3','font-size':12},axis(val))}
 node(svg,'line',{x1:l,y1:y(0),x2:r,y2:y(0),stroke:'#b8c4d3','stroke-width':1.6});
 for(let i=0;i<=4;i++){const s=hi*i/4;node(svg,'text',{x:x(s),y:b+21,'text-anchor':i===0?'start':i===4?'end':'middle','font-size':12,fill:'#a7b2c3'},axis(s))}
 for(const [fun,color,key] of [[f,'#82c7ac','call'],[g,'#aebcec','put']]){node(svg,'path',{d:[0,k,hi].map((s,i)=>(i?'L':'M')+x(s)+' '+y(fun(s))).join(' '),stroke:color,fill:'none','stroke-width':3,'data-option':key})}
 node(svg,'line',{x1:x(spot),x2:x(spot),y1:t,y2:b,stroke:'#e5bf88','stroke-dasharray':'5 4'});
 for(const [value,color] of [[f(spot),'#82c7ac'],[g(spot),'#aebcec']])node(svg,'circle',{cx:x(spot),cy:y(value),r:5,fill:color,stroke:'#132034','stroke-width':1.5});
 for(const [s,color] of [[p.call_break_even,'#82c7ac'],[p.put_break_even,'#aebcec']])if(s!==null)node(svg,'circle',{cx:x(s),cy:y(0),r:4.5,fill:'#132034',stroke:color,'stroke-width':2});
 svg.setAttribute('aria-label',translate('到期标的价格 '+fmt(spot)+'；买入看涨每单位净损益 '+fmt(f(spot),true)+'，买入看跌 '+fmt(g(spot),true),'Expiration price '+fmt(spot)+'; purchased call net per unit '+fmt(f(spot),true)+', purchased put '+fmt(g(spot),true)));
}
function render(){
 let v,p;
 try{v=ids.slice(0,4).map(k=>cents($(k).value.trim()));const m=$('mult').value.trim();if(!/^\d{1,4}$/.test(m))throw Error();v.push(Number(m));p=options(...v)}catch{for(const k of outputs){$(k).textContent='—';$(k).classList.remove('positive','negative')}$('chart').replaceChildren();$('status').dataset.state='error';$('status').textContent=translate('请填写完整的金额与有效正整数乘数。空值不按零处理。','Enter complete amounts and a valid positive contract multiplier. Blanks are not zero.');return}
 const m=v[4];for(const k of ['call','put']){$(k+'-net').textContent=fmt(p[k+'_net'],true);$(k+'-net').classList.toggle('positive',p[k+'_net']>0);$(k+'-net').classList.toggle('negative',p[k+'_net']<0);$(k+'-intrinsic').textContent=fmt(p[k+'_intrinsic']);$(k+'-cost').textContent=fmt(p[k+'_cost']);$(k+'-value').textContent=fmt(p[k+'_intrinsic']*m);$(k+'-be').textContent=p[k+'_break_even']===null?translate('无非负价格','No nonnegative price'):fmt(p[k+'_break_even']);$(k+'-state').textContent=translate(p[k+'_intrinsic']>0?'价内':'无内在价值',p[k+'_intrinsic']>0?'In the money':'No intrinsic value')}
 $('status').dataset.state='balanced';$('status').textContent=translate('两个独立的多头合约；净损益 = 到期价值 − 初始权利金。','Two separate purchased contracts; net P&L = expiration value − initial premium.');chart(v,p);
}
for(const k of ids)$(k).addEventListener('input',render);
for(const b of document.querySelectorAll('[data-option-scenario]'))b.addEventListener('click',()=>{const v=scenarios[b.dataset.optionScenario];ids.forEach((k,i)=>$(k).value=i===4?String(v[i]):(v[i]/100).toFixed(2));render()});
document.addEventListener('market-language',render);render();
