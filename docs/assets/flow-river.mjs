import {translate} from './lang.mjs';
const canvas=document.getElementById('flow-river-lights'),ctx=canvas.getContext('2d');
const paint=document.querySelector('.flow-river-paint'),button=document.getElementById('flow-river-motion');
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),portrait=matchMedia('(orientation: portrait)');
// Hand-traced waterways in the original landscape; decorative light only,
// not investor flows, market data, or a simulation of a measurement.
const scenes={
 wide:{size:[1672,941],position:1,lamps:[[.115,.587,29],[.383,.763,26],[.813,.385,12],[.917,.386,12]],rivers:[
 {color:'245,219,190',points:[[.73,.313],[.77,.335],[.69,.36],[.64,.40],[.71,.44],[.78,.5],[.72,.54]]},
 {color:'198,221,255',points:[[.42,.428],[.47,.445],[.45,.481],[.51,.52],[.55,.56],[.50,.60],[.44,.63]]},
 {color:'201,222,255',points:[[.72,.55],[.65,.59],[.56,.63],[.60,.70],[.75,.72],[.77,.77],[.69,.805],[.64,.855]]},
 {color:'230,218,207',points:[[.82,.41],[.82,.46],[.82,.51],[.89,.54]]}
 ]},
 tall:{size:[1024,1536],position:.50,lamps:[[.345,.35,13],[.458,.35,14],[.626,.347,19],[.914,.335,24]],rivers:[
 {color:'243,220,191',points:[[.77,.39],[.77,.42],[.87,.46],[.82,.50],[.78,.54],[.73,.59],[.73,.64],[.66,.69],[.57,.74],[.43,.79],[.32,.85]]},
 {color:'199,224,255',points:[[.15,.446],[.24,.47],[.35,.49],[.48,.515],[.54,.533],[.68,.54]]},
 {color:'201,223,255',points:[[.1,.545],[.19,.58],[.27,.62],[.38,.65],[.49,.66],[.59,.67],[.68,.66]]}
 ]}
};
let paused=reduced.matches,raf=0,last=0,lastPaint=0,elapsed=0,w=0,h=0;
function resize(){w=innerWidth;h=innerHeight;const dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);if(ctx){ctx.setTransform(dpr,0,0,dpr,0,0);render()}}
function map(scene){const b=paint.getBoundingClientRect(),[iw,ih]=scene.size,k=Math.max(b.width/iw,b.height/ih);return {x:b.left+(b.width-iw*k)*scene.position,y:b.top+(b.height-ih*k)/2,w:iw*k,h:ih*k,k}}
function xy(p,m){return[m.x+p[0]*m.w,m.y+p[1]*m.h]}
function point(points,t){
 const u=Math.max(0,Math.min(.99999,t))*(points.length-1),i=Math.floor(u),f=u-i;
 const a=points[Math.max(0,i-1)],b=points[i],c=points[i+1],d=points[Math.min(points.length-1,i+2)];
 return [0,1].map(j=>.5*(2*b[j]+(-a[j]+c[j])*f+(2*a[j]-5*b[j]+4*c[j]-d[j])*f*f+(-a[j]+3*b[j]-3*c[j]+d[j])*f*f*f));
}
function glow(x,y,rx,ry,color,a,angle=0){
 if(!ctx||x+Math.max(rx,ry)<0||x-Math.max(rx,ry)>w||y+Math.max(rx,ry)<0||y-Math.max(rx,ry)>h)return;
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(rx,ry);
 const g=ctx.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'rgba('+color+','+a+')');g.addColorStop(.35,'rgba('+color+','+(a*.45)+')');g.addColorStop(1,'rgba('+color+',0)');ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
}
function river(arc,m,i){
 // Delicate bands of rippling reflection drift along the actual tributaries.
 // Horizontal ripples disperse as they approach the foreground.
 for(let j=0;j<26;j++){
  const t=(j/26+elapsed*.075)%1,p=point(arc.points,t);
  const [x,y]=xy(p,m),phase=t*22+j*1.32+i*3.2;
  const envelope=Math.sin(Math.PI*t),a=(.025+.20*Math.pow(.5+.5*Math.sin(phase),2))*envelope;
  const spread=(5+t*26)*m.k;
  glow(x,y,spread,(1.4+t*3.5)*m.k,arc.color,a);
  glow(x,y,spread*1.8,(7+t*12)*m.k,arc.color,a*.28);
 }
}
function render(){
 if(!ctx||!w||!h)return;ctx.clearRect(0,0,w,h);
 const scene=portrait.matches?scenes.tall:scenes.wide,m=map(scene);
 scene.rivers.forEach((arc,i)=>river(arc,m,i));
 scene.lamps.forEach(([x,y,r],i)=>{
  const [px,py]=xy([x,y],m),a=.17+.055*Math.sin(elapsed*1.7+i*2.1)+.027*Math.sin(elapsed*3.2+i*1.6);
  glow(px,py,r*m.k,r*m.k,'255,192,115',a);
  glow(px,py+22*m.k,r*m.k*1.6,r*m.k*.6,'236,183,113',a*.35);
 });
}
function tick(now){if(paused)return;if(last)elapsed+=Math.min(.08,(now-last)/1000);last=now;if(now-lastPaint>=36){render();lastPaint=now}raf=requestAnimationFrame(tick)}
function apply(){
 document.body.dataset.motion=paused?'paused':'playing';button.setAttribute('aria-pressed',String(paused));
 button.dataset.zh=paused?'恢复水光':'暂停水光';button.dataset.en=paused?'Resume river light':'Pause river light';
 button.textContent=translate(button.dataset.zh,button.dataset.en);cancelAnimationFrame(raf);last=0;lastPaint=0;if(!paused)raf=requestAnimationFrame(tick);
}
button.addEventListener('click',()=>{paused=!paused;apply()});reduced.addEventListener('change',e=>{paused=e.matches;apply()});
document.addEventListener('market-language',()=>{button.textContent=translate(button.dataset.zh,button.dataset.en)});
addEventListener('resize',resize,{passive:true});portrait.addEventListener('change',resize);resize();apply();
