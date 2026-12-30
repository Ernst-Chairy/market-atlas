import {portfolio,scenarios} from './portfolio.mjs';
import {language,translate} from './lang.mjs';
const $=id=>document.getElementById('risk-'+id);
const inputs=['weight','vol-a','vol-b','rho','shock-a','shock-b'];
const outputs=['sigma','benchmark','stress','a','b','cov','var'];
const ns='http://www.w3.org/2000/svg';
function node(parent,tag,attrs,text=''){const el=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));if(text)el.textContent=text;parent.append(el);return el}
const num=(n,sign=false)=>(sign&&n>0?'+':'')+(n<0?'−':'')+Math.abs(n).toFixed(2);
function chart(v,p){
 const svg=$('chart');svg.replaceChildren();
 const l=60,r=530,t=28,b=270, ceiling=Math.max(10,Math.ceil(Math.max(v[1],v[2])/10)*10);
 const x=w=>l+(r-l)*w/100,y=s=>b-(b-t)*s/ceiling;
 for(let i=0;i<=4;i++){const yv=i*ceiling/4;node(svg,'line',{x1:l,y1:y(yv),x2:r,y2:y(yv),stroke:'#304158'});node(svg,'text',{x:l-8,y:y(yv)+4,'text-anchor':'end',fill:'#a7b2c3','font-size':13},yv.toFixed(yv%1?1:0)+'%')}
 for(const w of [0,25,50,75,100]){node(svg,'line',{x1:x(w),y1:t,x2:x(w),y2:b,stroke:'#304158','stroke-dasharray':'2 4'});node(svg,'text',{x:x(w),y:b+22,'text-anchor':w===0?'start':w===100?'end':'middle','font-size':13,fill:'#a7b2c3'},w+'%')}
 for(const [rho,color,dash] of [[100,'#9daaca','7 5'],[v[3],'#82c7ac','none']]){
  const pts=Array.from({length:101},(_,w)=>[x(w),y(portfolio(w,v[1],v[2],rho,v[4],v[5]).volatility)]);
  node(svg,'path',{d:pts.map(([px,py],i)=>(i?'L':'M')+px+' '+py).join(' '),fill:'none',stroke:color,'stroke-width':2.5,'stroke-dasharray':dash});
 }
 node(svg,'line',{x1:x(v[0]),y1:y(p.volatility),x2:x(v[0]),y2:b,stroke:'#e5bf88','stroke-dasharray':'3 4'});
 node(svg,'circle',{cx:x(v[0]),cy:y(p.volatility),r:5.5,fill:'#e5bf88',stroke:'#132034','stroke-width':1.5});
 svg.setAttribute('aria-label',translate('当前权重 '+v[0]+'%，年化波动率 '+num(p.volatility)+'%。','At '+v[0]+'% weight, annual volatility is '+num(p.volatility)+'%.'));
}
function render(){
 let v,p;const status=$('status');
 try{
  v=inputs.map(k=>{const x=$(k).value.trim();if(!/^-?\d+$/.test(x))throw new Error();return Number(x)});
  p=portfolio(...v);
 }catch{for(const k of outputs)$(k).textContent='—';$('chart').replaceChildren();$('weight-b').textContent='';status.dataset.state='error';status.textContent=translate('请输入范围内的完整整数，不把缺失值当作零。','Enter complete integers within the given ranges; missing values are not zero.');return}
 $('weight-b').textContent=translate('资产 B 权重：','Asset B weight: ')+(100-v[0])+'% · ρ = '+(v[3]/100).toFixed(2);
 $('sigma').textContent=num(p.volatility)+'%';$('benchmark').textContent=num(p.perfect_positive)+'%';$('stress').textContent=num(p.stress_num/100,true)+'%';
 for(const [id,key] of [['a','a_num'],['b','b_num'],['cov','cov_num'],['var','variance_num']])$(id).textContent=num(p[key]/1e6,id==='cov')+' %²';
 status.dataset.state='balanced';status.textContent=translate('仅模型假设：波动率不是最大损失，压力回报是独立输入。','Model assumptions only: volatility is not a maximum loss; stress returns are independent inputs.');
 chart(v,p);
}
for(const k of inputs)$(k).addEventListener('input',render);
for(const b of document.querySelectorAll('[data-risk]'))b.addEventListener('click',()=>{const v=scenarios[b.dataset.risk];inputs.forEach((k,i)=>$(k).value=String(v[i]));render()});
document.addEventListener('market-language',render);
render();
