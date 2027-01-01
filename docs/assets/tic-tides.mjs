import {translate} from './lang.mjs';

const canvas=document.getElementById('tide-luminescence'),ctx=canvas.getContext('2d');
const paint=document.querySelector('.tide-paint'),button=document.getElementById('tide-motion');
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),portrait=matchMedia('(orientation: portrait)');
// Artist-authored normalized wave paths aligned with the two original paintings.
// These paths, colors and timing are decorative; no path is a market-data series.
const landscape=[
 {color:'244,190,119',speed:.14,phase:.12,points:[[.04,.96],[.21,.90],[.35,.87],[.47,.825],[.59,.797],[.71,.777],[.83,.831],[.93,.78],[1,.70]]},
 {color:'180,220,247',speed:.16,phase:.49,points:[[.14,.72],[.28,.686],[.43,.628],[.51,.562],[.61,.516],[.72,.515],[.81,.457],[.92,.423],[.85,.406]]},
 {color:'251,207,143',speed:.18,phase:.71,points:[[.68,.61],[.73,.585],[.80,.553],[.89,.52],[.97,.496],[.995,.465],[.96,.43],[.86,.401],[.75,.374],[.71,.384]]},
 {color:'207,229,255',speed:.11,phase:.36,points:[[.46,.048],[.57,.097],[.67,.145],[.75,.206],[.84,.261],[.94,.32],[.99,.327]]}
];
const vertical=[
 {color:'250,202,142',speed:.14,phase:.16,points:[[.10,.99],[.25,.949],[.42,.923],[.59,.872],[.66,.827],[.64,.807],[.56,.785],[.47,.804]]},
 {color:'190,222,248',speed:.17,phase:.45,points:[[.12,.862],[.24,.854],[.42,.86],[.56,.899],[.65,.875],[.76,.83],[.74,.798],[.61,.775],[.50,.793]]},
 {color:'247,195,123',speed:.16,phase:.63,points:[[.28,.806],[.39,.779],[.46,.745],[.43,.704],[.48,.676],[.66,.65],[.84,.623],[.89,.596],[.81,.552],[.78,.515],[.86,.487],[.82,.463]]},
 {color:'195,220,253',speed:.11,phase:.32,points:[[.85,.012],[.79,.039],[.72,.08],[.68,.122],[.62,.164],[.58,.216]]}
];
let paused=reduced.matches,raf=0,last=0,lastPaint=0,elapsed=0,w=0,h=0,dpr=1;
function resize(){
 w=innerWidth;h=innerHeight;dpr=Math.min(devicePixelRatio||1,2);
 canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
 ctx.setTransform(dpr,0,0,dpr,0,0);
 render();
}
function mapping(){
 const box=paint.getBoundingClientRect(),[iw,ih]=portrait.matches?[1024,1536]:[1672,941];
 const scale=Math.max(box.width/iw,box.height/ih);
 return {x:box.left+(box.width-iw*scale)/2,y:box.top+(box.height-ih*scale)/2,width:iw*scale,height:ih*scale,scale};
}
// Catmull-Rom interpolation keeps light trails continuous at the painted turns.
function point(points,t){
 const u=Math.max(0,Math.min(.999999,t))*(points.length-1),i=Math.floor(u),f=u-i;
 const a=points[Math.max(0,i-1)],b=points[i],c=points[i+1],d=points[Math.min(points.length-1,i+2)];
 return [0,1].map(j=>.5*((2*b[j])+(-a[j]+c[j])*f+(2*a[j]-5*b[j]+4*c[j]-d[j])*f*f+(-a[j]+3*b[j]-3*c[j]+d[j])*f*f*f));
}
function pixel(points,t,m){const [x,y]=point(points,t);return [m.x+x*m.width,m.y+y*m.height]}
function glow(x,y,r,color,alpha){
 if(x+r<0||x-r>w||y+r<0||y-r>h)return;
 const g=ctx.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,'rgba('+color+','+alpha+')');g.addColorStop(.35,'rgba('+color+','+(alpha*.36)+')');g.addColorStop(1,'rgba('+color+',0)');
 ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
}
function stream(route,m,t){
 const q=(t*route.speed+route.phase)%1,span=.19, fade=Math.min(1,q/.035,(1-q)/.08),k=Math.max(.7,Math.min(1.35,m.scale));
 if(fade<=0)return;
 // Short, diffuse highlights on the wave crests, not synthetic ticker lines.
 for(let j=0;j<30;j++){
  const f=j/30,a=q-span+f*span,b=q-span+(j+1)/30*span;
  if(b<0||a>1)continue;
  const from=pixel(route.points,Math.max(0,a),m),to=pixel(route.points,b,m);
  const opacity=.42*f*f*fade;ctx.lineCap='round';
  ctx.lineWidth=2.8*k;ctx.strokeStyle='rgba('+route.color+','+opacity*.55+')';ctx.beginPath();ctx.moveTo(...from);ctx.lineTo(...to);ctx.stroke();
  ctx.lineWidth=1.1*k;ctx.strokeStyle='rgba(245,240,233,'+opacity+')';ctx.beginPath();ctx.moveTo(...from);ctx.lineTo(...to);ctx.stroke();
 }
 const [x,y]=pixel(route.points,q,m);
 glow(x,y,39*k,route.color,.18*fade);glow(x,y,8*k,route.color,.73*fade);
 for(let j=1;j<7;j++){
  const trail=q-j*.017;if(trail<=0)continue;
  const [px,py]=pixel(route.points,trail,m),offset=Math.sin(j*2.9+t*.7)*3*k;
  glow(px,py+offset,2.4*k,route.color,.48*(1-j/7)*fade);
 }
}
function render(){
 if(!ctx||!w||!h)return;
 ctx.clearRect(0,0,w,h);const m=mapping(),routes=portrait.matches?vertical:landscape;
 routes.forEach(route=>stream(route,m,elapsed));
 const pulses=portrait.matches?[[.815,.46,75,'241,200,139'],[.54,.82,95,'179,216,255'],[.73,.12,66,'175,210,252']]:[[.92,.34,83,'245,205,151'],[.82,.63,115,'231,195,153'],[.71,.19,91,'162,206,249']];
 for(const [x,y,r,col] of pulses)glow(m.x+x*m.width,m.y+y*m.height,r*m.scale,col,.065+.04*Math.sin(elapsed*1.05+x*6));
}
function tick(now){
 if(paused)return;
 if(last)elapsed+=Math.min(.08,(now-last)/1000);
 last=now;if(now-lastPaint>=32){render();lastPaint=now}raf=requestAnimationFrame(tick);
}
function apply(){
 document.body.dataset.motion=paused?'paused':'playing';
 button.setAttribute('aria-pressed',String(paused));
 button.dataset.zh=paused?'恢复光潮':'暂停光潮';
 button.dataset.en=paused?'Resume tides':'Pause tides';
 button.textContent=translate(button.dataset.zh,button.dataset.en);
 cancelAnimationFrame(raf);last=0;lastPaint=0;
 if(!paused){raf=requestAnimationFrame(tick)}
}
button.addEventListener('click',()=>{paused=!paused;apply()});
reduced.addEventListener('change',e=>{paused=e.matches;apply()});
document.addEventListener('market-language',()=>{button.textContent=translate(button.dataset.zh,button.dataset.en)});
addEventListener('resize',resize,{passive:true});
portrait.addEventListener('change',resize);
resize();apply();
