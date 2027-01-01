import {translate} from './lang.mjs';
const canvas=document.getElementById('method-measure-lights'),ctx=canvas.getContext('2d');
const paint=document.querySelector('.method-measure-paint'),button=document.getElementById('method-measure-motion');
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),portrait=matchMedia('(orientation: portrait)');
// Original optical-room imagery: refracted beams, candle flame, drifting
// reflective dust and moonlight. Nothing here is a market observation.
const scenes={
 wide:{size:[1672,941],position:1,moon:[.897,.103],candle:[.567,.35],prism:[.858,.574],rays:[[.475,.703,'181,210,255'],[.58,.77,'251,245,230'],[.66,.83,'249,179,126']],window:[[.652,.216],[.75,.2],[.823,.208]]},
 tall:{size:[1024,1536],position:.92,moon:[.907,.185],candle:[.19,.36],prism:[.794,.463],rays:[[.315,.451,'181,210,255'],[.24,.50,'251,245,230'],[.26,.54,'249,179,126']],window:[[.75,.15],[.72,.25],[.78,.32]]}
};
let paused=reduced.matches,raf=0,last=0,lastPaint=0,elapsed=0,w=0,h=0;
function resize(){w=innerWidth;h=innerHeight;const dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);if(ctx){ctx.setTransform(dpr,0,0,dpr,0,0);render()}}
function map(scene){const b=paint.getBoundingClientRect(),[iw,ih]=scene.size,k=Math.max(b.width/iw,b.height/ih);return {x:b.left+(b.width-iw*k)*scene.position,y:b.top+(b.height-ih*k)/2,w:iw*k,h:ih*k,k}}
function xy(p,m){return[m.x+p[0]*m.w,m.y+p[1]*m.h]}
function glow(x,y,rx,ry,color,a,angle=0){
 if(!ctx||x+Math.max(rx,ry)<0||x-Math.max(rx,ry)>w||y+Math.max(rx,ry)<0||y-Math.max(rx,ry)>h)return;
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(rx,ry);
 const g=ctx.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'rgba('+color+','+a+')');g.addColorStop(.35,'rgba('+color+','+(a*.40)+')');g.addColorStop(1,'rgba('+color+',0)');ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
}
function render(){
 if(!ctx||!w||!h)return;ctx.clearRect(0,0,w,h);
 const scene=portrait.matches?scenes.tall:scenes.wide,m=map(scene);
 const [mx,my]=xy(scene.moon,m),[cx,cy]=xy(scene.candle,m),[px,py]=xy(scene.prism,m);
 glow(mx,my,70*m.k,66*m.k,'199,221,255',.1+.055*Math.sin(elapsed*.54));
 const flame=.27+.095*Math.sin(elapsed*2.31)+.045*Math.sin(elapsed*6.17);
 glow(cx+Math.sin(elapsed*2.2)*1.6*m.k,cy,16*m.k,31*m.k,'255,203,121',flame);
 glow(cx,cy+40*m.k,84*m.k,106*m.k,'253,182,105',flame*.21);
 glow(px,py,35*m.k,25*m.k,'238,242,255',.12+.095*Math.sin(elapsed*.94));
 // Each distinct color glides along its corresponding painted ray,
 // preserving the visual independence of the optical paths.
 scene.rays.forEach(([x,y,color],i)=>{
  const [ex,ey]=xy([x,y],m),a=Math.atan2(ey-py,ex-px);
  const t=(elapsed*.15+i*.22)%1,fade=Math.sin(Math.PI*t)**2;
  const qx=px+(ex-px)*t,qy=py+(ey-py)*t;
  glow(qx,qy,102*m.k,8*m.k,color,.29*fade,a);
  glow(qx,qy,156*m.k,24*m.k,color,.09*fade,a);
  for(let j=0;j<8;j++){
   const u=(t+j*.127)%1,dx=px+(ex-px)*u,dy=py+(ey-py)*u+Math.sin(elapsed*.9+j*2+i)*6*m.k;
   glow(dx,dy,2.5*m.k,2*m.k,color,.18*Math.sin(Math.PI*u)**2*(.4+.6*Math.sin(elapsed*1.4+j)**2));
  }
 });
 scene.window.forEach((p,i)=>{const [x,y]=xy(p,m);glow(x+Math.sin(elapsed*.5+i)*9*m.k,y,34*m.k,83*m.k,'169,195,241',.04+.035*Math.sin(elapsed*.55+i))});
}
function tick(now){if(paused)return;if(last)elapsed+=Math.min(.08,(now-last)/1000);last=now;if(now-lastPaint>=36){render();lastPaint=now}raf=requestAnimationFrame(tick)}
function apply(){
 document.body.dataset.motion=paused?'paused':'playing';button.setAttribute('aria-pressed',String(paused));button.dataset.zh=paused?'恢复光影':'暂停光影';button.dataset.en=paused?'Resume light':'Pause light';
 button.textContent=translate(button.dataset.zh,button.dataset.en);cancelAnimationFrame(raf);last=0;lastPaint=0;if(!paused)raf=requestAnimationFrame(tick);
}
button.addEventListener('click',()=>{paused=!paused;apply()});reduced.addEventListener('change',e=>{paused=e.matches;apply()});
document.addEventListener('market-language',()=>{button.textContent=translate(button.dataset.zh,button.dataset.en)});
addEventListener('resize',resize,{passive:true});portrait.addEventListener('change',resize);resize();apply();
