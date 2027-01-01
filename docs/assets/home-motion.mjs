
(function(){
const nav=document.getElementById('nav'),menu=document.getElementById('menu-toggle'),motion=document.getElementById('motion'),label=document.getElementById('motion-label'),icon=document.getElementById('motion-icon');
const chinese=()=>document.documentElement.lang.startsWith('zh');
let paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
const updateMotion=()=>{label.textContent=chinese()?(paused?'恢复光流':'暂停光流'):(paused?'Resume currents':'Pause currents');motion.setAttribute('aria-pressed',String(paused));icon.setAttribute('d',paused?'M5 2l9 6-9 6z':'M4 2h3v12H4zM9 2h3v12H9z')};
document.addEventListener('market-language',updateMotion);updateMotion();
menu.addEventListener('click',()=>{const state=nav.classList.toggle('open');menu.setAttribute('aria-expanded',String(state));menu.textContent=state?'×':'☰'});
nav.addEventListener('click',e=>{if(e.target.closest('a')){nav.classList.remove('open');menu.setAttribute('aria-expanded','false');menu.textContent='☰';nav.querySelectorAll('details').forEach(d=>d.open=false)}});
nav.querySelectorAll('details').forEach(d=>d.addEventListener('toggle',()=>{if(d.open)nav.querySelectorAll('details').forEach(other=>{if(other!==d)other.open=false})}));
document.addEventListener('keydown',e=>{if(e.key==='Escape'){nav.classList.remove('open');menu.setAttribute('aria-expanded','false');menu.textContent='☰';nav.querySelectorAll('details').forEach(d=>d.open=false)}});
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.mast'))nav.querySelectorAll('details').forEach(d=>d.open=false);if(paused||e.target.closest('a,button,summary,input,select,textarea,canvas,[role="button"],svg')||window.getSelection()?.toString())return;const star=document.createElement('span');star.textContent='✦';star.className='spark';star.style.left=e.clientX+'px';star.style.top=e.clientY+'px';star.setAttribute('aria-hidden','true');document.body.append(star);setTimeout(()=>star.remove(),900)});
const canvas=document.getElementById('currents'),ctx=canvas.getContext('2d');if(!ctx){motion.hidden=true;return}
let W,H,D,t=0,last=0,raf=0,active=true;const TAU=Math.PI*2;const seed=(n)=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v)};
function resize(){D=Math.min(2,window.devicePixelRatio||1);W=innerWidth;H=innerHeight;canvas.width=Math.round(W*D);canvas.height=Math.round(H*D);ctx.setTransform(D,0,0,D,0,0);draw(t)}
function glow(x,y,rx,ry,color,alpha){ctx.save();ctx.translate(x,y);ctx.scale(rx,ry);const g=ctx.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'rgba('+color+','+alpha+')');g.addColorStop(.36,'rgba('+color+','+(alpha*.28)+')');g.addColorStop(1,'rgba('+color+',0)');ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore()}
// Actual image-space paths, chosen to follow the painted routes. The artwork is not data.
const iw=1672,ih=941;
function imagePoint(x,y){const sc=Math.max(W/iw,H/ih),sw=iw*sc,sh=ih*sc,px=W<=760?.69:.5;return [(W-sw)*px+x*sw,(H-sh)*.5+y*sh]}
const arcs=[
 [[.28,.59],[.40,.56],[.46,.66],[.48,.70]],
 [[.48,.70],[.60,.54],[.75,.57],[.86,.75]],
 [[.32,.88],[.52,.83],[.68,.61],[.86,.75]],
 [[.86,.75],[.98,.68],[1.01,.58],[.88,.51]],
 [[.65,.44],[.73,.29],[.81,.31],[.92,.37]],
 [[.49,.53],[.56,.46],[.60,.51],[.65,.49]]];
function point(path,t){let v=1-t;let x=v*v*v*path[0][0]+3*v*v*t*path[1][0]+3*v*t*t*path[2][0]+t*t*t*path[3][0];let y=v*v*v*path[0][1]+3*v*v*t*path[1][1]+3*v*t*t*path[2][1]+t*t*t*path[3][1];return imagePoint(x,y)}
function draw(tt){
 ctx.clearRect(0,0,W,H);ctx.globalCompositeOperation='screen';ctx.lineCap='round';
 // Soft ambient cloud light follows the same image. At most three broad, low-opacity fields.
 let a=imagePoint(.83+.021*Math.sin(tt*.075),.45+.022*Math.cos(tt*.063));glow(a[0],a[1],W*.30,H*.30,'152,104,118',.055+.020*Math.sin(tt*.12));
 let b=imagePoint(.69+.018*Math.cos(tt*.09),.63+.02*Math.sin(tt*.07));glow(b[0],b[1],W*.34,H*.21,'127,146,192',.048+.019*Math.cos(tt*.10));
 let c=imagePoint(.44+.023*Math.sin(tt*.075),.70);glow(c[0],c[1],W*.22,H*.18,'183,133,91',.035);
 // Six painted routes; highlights slowly travel along them, with warm gold rather than a neon field.
 for(let j=0;j<arcs.length;j++){
   let u=(.12+j*.17+tt*(.019+.003*(j%3)))%1,tail=Math.max(0,u-.028);
   const [x,y]=point(arcs[j],u),[x0,y0]=point(arcs[j],tail);
   if(x>=-40&&x<=W+40&&y>=-40&&y<=H+40){
    const g=ctx.createLinearGradient(x0,y0,x,y);g.addColorStop(0,'rgba(245,189,111,0)');g.addColorStop(.76,'rgba(234,186,124,.35)');g.addColorStop(1,'rgba(255,220,167,.89)');
    ctx.strokeStyle=g;ctx.lineWidth=1.35;ctx.beginPath();ctx.moveTo(x0,y0);
    for(let k=1;k<=7;k++){const p=point(arcs[j],tail+(u-tail)*k/7);ctx.lineTo(...p)}ctx.stroke();
    glow(x,y,18,12,'247,185,113',.30);ctx.fillStyle='rgba(255,222,170,.88)';ctx.beginPath();ctx.arc(x,y,1.3,0,TAU);ctx.fill();
   }
 }
 // Fixed luminance at existing route hubs flickers slowly and independently.
 for(const [j,x,y] of [[0,.28,.59],[1,.48,.70],[2,.86,.75],[3,.34,.88],[4,.49,.53]]){
  const p=imagePoint(x,y),v=(.10+.07*Math.sin(tt*.65+j*1.2));glow(p[0],p[1],19,14,'244,182,104',v);ctx.fillStyle='rgba(255,221,164,'+(v*2.5)+')';ctx.beginPath();ctx.arc(p[0],p[1],1.1,0,TAU);ctx.fill();
 }
 // A few distant stars in the painted night sky, gently breathing.
 for(let j=0;j<23;j++){
   let p=imagePoint(.1+.8*seed(j+80),.02+.30*seed(j+33));let v=(.10+.16*seed(j+10))*(.75+.25*Math.sin(tt*.41+j));
   ctx.fillStyle='rgba(208,218,242,'+v+')';ctx.beginPath();ctx.arc(p[0],p[1],j%6===0?1.0:.48,0,TAU);ctx.fill()
 }
 ctx.globalCompositeOperation='source-over';
}
function loop(ms){if(!active||paused){raf=0;last=0;return}if(!last)last=ms;t+=Math.min(ms-last,50)/1000;last=ms;draw(t);raf=requestAnimationFrame(loop)}
function resume(){if(active&&!paused&&!raf)raf=requestAnimationFrame(loop)}
motion.addEventListener('click',()=>{paused=!paused;updateMotion();if(paused&&raf){cancelAnimationFrame(raf);raf=0;last=0}else resume()});
window.addEventListener('resize',resize);document.addEventListener('visibilitychange',()=>{active=!document.hidden;if(!active&&raf){cancelAnimationFrame(raf);raf=0;last=0}else resume()});
matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',e=>{if(e.matches){paused=true;updateMotion();if(raf)cancelAnimationFrame(raf);raf=0;last=0}});
resize();resume();
})();
