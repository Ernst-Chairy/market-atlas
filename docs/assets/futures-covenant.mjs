import {translate} from './lang.mjs';
const canvas=document.getElementById('futures-covenant-lights'),ctx=canvas.getContext('2d');
const paint=document.querySelector('.futures-covenant-paint'),button=document.getElementById('futures-covenant-motion');
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),portrait=matchMedia('(orientation: portrait)');
// Decorative wind and reflected silk follow the original painted plateau.
// They never represent a futures price, settlement event, or cash flow.
const scenes={
 wide:{size:[1672,941],position:1,moon:[.927,.09],silk:[[.68,.165],[.735,.13],[.804,.144],[.857,.166],[.826,.245],[.779,.28],[.708,.264]],lamps:[[.485,.59],[.534,.714],[.435,.82],[.568,.78]],
 streams:[[.31,.78,.83,.50,-.45,.50],[.45,.93,.98,.65,-.35,.62],[.25,.68,.79,.40,-.48,.36],[.38,.87,.79,.67,-.32,.44]]},
 tall:{size:[1024,1536],position:.5,moon:[.90,.056],silk:[[.39,.087],[.54,.102],[.65,.155],[.75,.18],[.67,.227],[.56,.248],[.83,.279]],lamps:[],
 streams:[[.06,.85,.85,.57,-.38,.62],[.15,.73,.82,.48,-.35,.50],[.01,.94,.69,.71,-.30,.36],[.35,.60,1,.44,-.31,.50]]}
};
let paused=reduced.matches,raf=0,last=0,lastPaint=0,elapsed=0,w=0,h=0;
function resize(){w=innerWidth;h=innerHeight;const dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);if(ctx){ctx.setTransform(dpr,0,0,dpr,0,0);render()}}
function map(scene){const b=paint.getBoundingClientRect(),[iw,ih]=scene.size,k=Math.max(b.width/iw,b.height/ih);return {x:b.left+(b.width-iw*k)*scene.position,y:b.top+(b.height-ih*k)/2,w:iw*k,h:ih*k,k}}
function xy(p,m){return[m.x+p[0]*m.w,m.y+p[1]*m.h]}
function glow(x,y,rx,ry,color,a,angle=0){
 if(!ctx||x+Math.max(rx,ry)<0||x-Math.max(rx,ry)>w||y+Math.max(rx,ry)<0||y-Math.max(rx,ry)>h)return;
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(rx,ry);
 const g=ctx.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'rgba('+color+','+a+')');g.addColorStop(.35,'rgba('+color+','+(a*.36)+')');g.addColorStop(1,'rgba('+color+',0)');ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
}
function render(){
 if(!ctx||!w||!h)return;ctx.clearRect(0,0,w,h);
 const scene=portrait.matches?scenes.tall:scenes.wide,m=map(scene);
 const [mx,my]=xy(scene.moon,m);
 glow(mx,my,80*m.k,76*m.k,'218,226,255',.12+.05*Math.sin(elapsed*.65));
 // Coherent luminous pressure travels across silk, a separate irregular
 // ribbon swells along the canyon wall, and painted lamp glints flicker.
 scene.silk.forEach((p,i)=>{
  const [x,y]=xy(p,m),wave=Math.pow(.5+.5*Math.sin(elapsed*.92-i*.7),3);
  glow(x+Math.sin(elapsed*.7+i)*5*m.k,y+Math.sin(elapsed*.65+i)*3*m.k,36*m.k,15*m.k,'255,239,211',.045+.24*wave,-.35+i*.13);
 });
 scene.streams.forEach(([x0,y0,x1,y1,angle,speed],i)=>{
  const t=(elapsed*.105*speed+i*.21)%1,fade=Math.sin(Math.PI*t)**2;
  const x=x0+(x1-x0)*t,y=y0+(y1-y0)*t+.025*Math.sin(t*Math.PI*2+i);
  const [cx,cy]=xy([x,y],m);
  glow(cx,cy,158*m.k,13*m.k,'221,231,252',.20*fade,angle);
  glow(cx-25*m.k,cy+5*m.k,225*m.k,40*m.k,'177,206,252',.065*fade,angle);
  for(let j=0;j<7;j++){const dx=(j-3)*18*m.k,dy=Math.sin(j*1.8+elapsed*.9)*6*m.k;glow(cx+dx,cy+dx*Math.tan(angle)+dy,3.4*m.k,1.7*m.k,'243,225,195',.24*fade*(.40+.60*Math.sin(elapsed*1.2+j)**2),angle)}
 });
 scene.lamps.forEach((p,i)=>{const [x,y]=xy(p,m);glow(x,y,16*m.k,16*m.k,'255,195,126',.19+.07*Math.sin(elapsed*1.7+i))});
}
function tick(now){if(paused)return;if(last)elapsed+=Math.min(.08,(now-last)/1000);last=now;if(now-lastPaint>=36){render();lastPaint=now}raf=requestAnimationFrame(tick)}
function apply(){
 document.body.dataset.motion=paused?'paused':'playing';button.setAttribute('aria-pressed',String(paused));
 button.dataset.zh=paused?'恢复风影':'暂停风影';button.dataset.en=paused?'Resume wind':'Pause wind';
 button.textContent=translate(button.dataset.zh,button.dataset.en);cancelAnimationFrame(raf);last=0;lastPaint=0;if(!paused)raf=requestAnimationFrame(tick);
}
button.addEventListener('click',()=>{paused=!paused;apply()});reduced.addEventListener('change',e=>{paused=e.matches;apply()});
document.addEventListener('market-language',()=>{button.textContent=translate(button.dataset.zh,button.dataset.en)});
addEventListener('resize',resize,{passive:true});portrait.addEventListener('change',resize);resize();apply();
