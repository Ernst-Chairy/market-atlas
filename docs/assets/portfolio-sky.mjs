import {translate} from './lang.mjs';
const canvas=document.getElementById('portfolio-sky-lights'),ctx=canvas.getContext('2d');
const paint=document.querySelector('.portfolio-sky-paint'),button=document.getElementById('portfolio-sky-motion');
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),portrait=matchMedia('(orientation: portrait)');
// Hand-traced painterly aurora arcs and the two individual mountain windows.
// They carry no covariance, price or probability meaning.
const scenes={
 wide:{size:[1672,941],position:1,lamps:[[.276,.632,26],[.934,.702,22]],veils:[
  {color:'177,139,242',points:[[.34,.48],[.44,.4],[.53,.33],[.60,.27],[.64,.20],[.61,.13],[.55,.09],[.44,.045]]},
  {color:'197,216,255',points:[[.55,.41],[.62,.36],[.69,.31],[.75,.25],[.82,.22],[.90,.18],[.92,.12],[.88,.06]]},
  {color:'193,156,244',points:[[.68,.37],[.75,.33],[.81,.27],[.88,.22],[.94,.17],[.96,.10],[.94,.025]]}
 ]},
 tall:{size:[1024,1536],position:.56,lamps:[[.223,.695,37],[.853,.641,37]],veils:[
  {color:'188,154,244',points:[[.14,.48],[.30,.45],[.44,.41],[.58,.39],[.70,.38],[.79,.36],[.83,.29],[.86,.23],[.89,.15],[.91,.05]]},
  {color:'207,224,255',points:[[.28,.47],[.46,.42],[.56,.40],[.70,.37],[.80,.32],[.85,.27],[.92,.24],[.99,.19]]},
  {color:'177,148,244',points:[[.17,.51],[.31,.49],[.49,.47],[.63,.43],[.77,.42],[.88,.37],[.94,.31],[.99,.27]]}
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
function veil(arc,m,i){
 // Diffuse overlapping light folds travel along the painter's actual aurora.
 // Not a line graph: soft atmospheric intensity changes and vertical wisps.
 for(let j=0;j<22;j++){
  const t=j/21,p=point(arc.points,t),phase=t*9-elapsed*.87+i*2.3;
  const offset=.009*Math.sin(phase),[x,y]=xy([p[0]+offset,p[1]+.008*Math.sin(phase*.7)],m);
  const pulse=Math.pow(.5+.5*Math.sin(phase),2)*Math.sin(Math.PI*t),a=(.018+.12*pulse);
  glow(x,y,22*m.k,82*m.k,arc.color,a,-.28+.14*Math.sin(phase*.65));
  glow(x,y-21*m.k,36*m.k,116*m.k,arc.color,a*.34,-.32);
 }
}
function render(){
 if(!ctx||!w||!h)return;ctx.clearRect(0,0,w,h);
 const scene=portrait.matches?scenes.tall:scenes.wide,m=map(scene);
 scene.veils.forEach((arc,i)=>veil(arc,m,i));
 scene.lamps.forEach(([x,y,r],i)=>{
  const [px,py]=xy([x,y],m),a=.17+.055*Math.sin(elapsed*1.7+i*2.1)+.027*Math.sin(elapsed*3.2+i*1.6);
  glow(px,py,r*m.k,r*m.k,'255,192,115',a);
  glow(px,py+22*m.k,r*m.k*1.6,r*m.k*.6,'236,183,113',a*.35);
 });
}
function tick(now){if(paused)return;if(last)elapsed+=Math.min(.08,(now-last)/1000);last=now;if(now-lastPaint>=36){render();lastPaint=now}raf=requestAnimationFrame(tick)}
function apply(){
 document.body.dataset.motion=paused?'paused':'playing';button.setAttribute('aria-pressed',String(paused));
 button.dataset.zh=paused?'恢复极光':'暂停极光';button.dataset.en=paused?'Resume aurora':'Pause aurora';
 button.textContent=translate(button.dataset.zh,button.dataset.en);cancelAnimationFrame(raf);last=0;lastPaint=0;if(!paused)raf=requestAnimationFrame(tick);
}
button.addEventListener('click',()=>{paused=!paused;apply()});reduced.addEventListener('change',e=>{paused=e.matches;apply()});
document.addEventListener('market-language',()=>{button.textContent=translate(button.dataset.zh,button.dataset.en)});
addEventListener('resize',resize,{passive:true});portrait.addEventListener('change',resize);resize();apply();
