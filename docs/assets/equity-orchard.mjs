import {translate} from './lang.mjs';
const canvas=document.getElementById('equity-orchard-lights'),ctx=canvas.getContext('2d');
const paint=document.querySelector('.equity-orchard-paint'),button=document.getElementById('equity-orchard-motion');
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),portrait=matchMedia('(orientation: portrait)');
// The conservatory's actual lanterns, moonlit leaves, and tiled floor.
// Decorative light is independent of stock returns and input values.
const scenes={
 wide:{size:[1672,941],position:1,lamps:[[.393,.389,29],[.421,.546,12],[.581,.588,15],[.707,.604,13]],moon:[.872,.066],
 leaves:[[.707,.047],[.684,.115],[.737,.157],[.786,.094],[.804,.213],[.861,.16],[.943,.231],[.914,.317],[.652,.281],[.609,.344],[.669,.405],[.729,.434],[.643,.468],[.593,.485],[.821,.45],[.932,.426],[.967,.41]],
 floor:[[.53,.93],[.60,.87],[.68,.83],[.73,.87]]},
 tall:{size:[1024,1536],position:.50,lamps:[[.166,.499,33],[.477,.486,22],[.573,.513,11],[.420,.5,8]],moon:[.16,.062],
 leaves:[[.904,.131],[.837,.181],[.94,.224],[.809,.275],[.67,.284],[.537,.303],[.784,.342],[.609,.36],[.429,.382],[.508,.421],[.669,.435],[.767,.429],[.354,.493],[.259,.549],[.77,.636],[.9,.705]],
 floor:[[.22,.755],[.35,.808],[.47,.668],[.45,.708]]}
};
let paused=reduced.matches,raf=0,last=0,lastPaint=0,elapsed=0,w=0,h=0;
function resize(){w=innerWidth;h=innerHeight;const dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);if(ctx){ctx.setTransform(dpr,0,0,dpr,0,0);render()}}
function map(scene){const b=paint.getBoundingClientRect(),[iw,ih]=scene.size,k=Math.max(b.width/iw,b.height/ih);return {x:b.left+(b.width-iw*k)*scene.position,y:b.top+(b.height-ih*k)/2,w:iw*k,h:ih*k,k}}
function xy(p,m){return[m.x+p[0]*m.w,m.y+p[1]*m.h]}
function glow(x,y,rx,ry,color,a,angle=0){
 if(!ctx||x+Math.max(rx,ry)<0||x-Math.max(rx,ry)>w||y+Math.max(rx,ry)<0||y-Math.max(rx,ry)>h)return;
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(rx,ry);
 const g=ctx.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'rgba('+color+','+a+')');g.addColorStop(.35,'rgba('+color+','+(a*.45)+')');g.addColorStop(1,'rgba('+color+',0)');ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
}
function render(){
 if(!ctx||!w||!h)return;ctx.clearRect(0,0,w,h);
 const scene=portrait.matches?scenes.tall:scenes.wide,m=map(scene);
 // A drifting shaft of diffuse moonlight travels across the leaves rather
 // than pretending the picture contains market-price or chart signals.
 const [mx,my]=xy(scene.moon,m),phase=elapsed*.48;
 glow(mx,my,77*m.k,70*m.k,'217,224,252',.10+.045*Math.sin(phase));
 scene.leaves.forEach((p,i)=>{
  const [x,y]=xy(p,m),sway=Math.sin(elapsed*.72+i*.55);
  const wave=Math.pow(.5+.5*Math.sin(elapsed*.91-i*.39),3);
  glow(x+sway*5*m.k,y+Math.sin(elapsed*.82+i)*3*m.k,12*m.k,5*m.k,'219,233,236',.05+.26*wave,-.6+i*.29);
  glow(x+sway*5*m.k,y,30*m.k,19*m.k,'201,220,242',.025+.08*wave);
 });
 // Warm lantern flame luminance and its broad reflection on the tile.
 scene.lamps.forEach(([x,y,r],i)=>{
  const [px,py]=xy([x,y],m),a=.22+.08*Math.sin(elapsed*1.4+i*2.1)+.04*Math.sin(elapsed*3.4+i);
  glow(px,py,r*m.k,r*m.k,'255,194,118',a);
  glow(px,py+20*m.k,r*m.k*1.9,r*m.k*2.3,'236,180,98',a*.28);
 });
 scene.floor.forEach((p,i)=>{
  const [x,y]=xy(p,m),a=.10+.045*Math.sin(elapsed*.9-i*.6);
  glow(x+Math.sin(elapsed*.34+i)*10*m.k,y,58*m.k,10*m.k,'238,195,133',a,-.3);
 });
}
function tick(now){if(paused)return;if(last)elapsed+=Math.min(.08,(now-last)/1000);last=now;if(now-lastPaint>=36){render();lastPaint=now}raf=requestAnimationFrame(tick)}
function apply(){
 document.body.dataset.motion=paused?'paused':'playing';button.setAttribute('aria-pressed',String(paused));
 button.dataset.zh=paused?'恢复园中微光':'暂停园中微光';button.dataset.en=paused?'Resume garden light':'Pause garden light';
 button.textContent=translate(button.dataset.zh,button.dataset.en);cancelAnimationFrame(raf);last=0;lastPaint=0;if(!paused)raf=requestAnimationFrame(tick);
}
button.addEventListener('click',()=>{paused=!paused;apply()});reduced.addEventListener('change',e=>{paused=e.matches;apply()});
document.addEventListener('market-language',()=>{button.textContent=translate(button.dataset.zh,button.dataset.en)});
addEventListener('resize',resize,{passive:true});portrait.addEventListener('change',resize);resize();apply();
