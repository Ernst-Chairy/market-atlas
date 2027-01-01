import {translate} from './lang.mjs';
const canvas=document.getElementById('option-futures-lights'),ctx=canvas.getContext('2d');
const paint=document.querySelector('.option-futures-paint'),button=document.getElementById('option-futures-motion');
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),portrait=matchMedia('(orientation: portrait)');
// Hand-traced lamps and moon reflections of the two original paintings.
// Neither branch corresponds to an option direction, market observation or forecast.
const scenes={
 wide:{size:[1672,941],position:1,moon:[.735,.104],lantern:[.665,.651,58],lamps:[
 [.585,.623,20],[.512,.432,18],[.485,.377,16],[.497,.33,14],[.519,.311,13],[.553,.315,12],[.576,.279,11],[.604,.265,10],[.622,.262,8],[.643,.253,8],[.658,.246,7],
 [.748,.624,20],[.771,.511,18],[.732,.481,16],[.786,.435,14],[.839,.407,13],[.882,.389,12],[.911,.38,10],[.934,.365,9],[.949,.358,8],[.961,.353,7]
 ],reflection:[[.728,.235,.76,.448,'200,168,250'],[.964,.348,.94,.565,'191,222,252']]},
 tall:{size:[1024,1536],position:.68,moon:[.878,.081],lantern:[.505,.721,57],lamps:[
 [.338,.633,15],[.322,.586,12],[.3,.612,11],[.397,.604,14],[.219,.576,9],[.147,.568,9],[.123,.566,8],[.062,.563,6],
 [.662,.632,15],[.701,.597,12],[.604,.603,13],[.678,.582,10],[.773,.565,9],[.826,.559,8],[.856,.556,7],[.915,.552,6]
 ],reflection:[[.14,.527,.16,.74,'199,222,255'],[.87,.525,.88,.71,'205,167,253']]}
};
let paused=reduced.matches,raf=0,last=0,lastDraw=0,elapsed=0,w=0,h=0;
function resize(){w=innerWidth;h=innerHeight;const dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);if(ctx){ctx.setTransform(dpr,0,0,dpr,0,0);render()}}
function map(scene){const b=paint.getBoundingClientRect(),[iw,ih]=scene.size,k=Math.max(b.width/iw,b.height/ih);return {x:b.left+(b.width-iw*k)*scene.position,y:b.top+(b.height-ih*k)/2,w:iw*k,h:ih*k,k}}
function xy(p,m){return[m.x+p[0]*m.w,m.y+p[1]*m.h]}
function glow(x,y,r,color,a){
 if(!ctx||x+r<0||x-r>w||y+r<0||y-r>h)return;
 const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba('+color+','+a+')');g.addColorStop(.3,'rgba('+color+','+(a*.43)+')');g.addColorStop(1,'rgba('+color+',0)');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
}
function reflect(band,m,index){
 const [x0,y0,x1,y1,color]=band;
 // Broken ribbons of reflected moonlight widen as waves approach the viewer.
 // Soft spatial variation and restrained opacity preserve the brushwork.
 for(let j=0;j<13;j++){
  const q=(elapsed*.091+j/13+index*.27)%1,angle=elapsed*.75+j*2.31+index;
  const x=x0+(x1-x0)*q+.009*Math.sin(angle),y=y0+(y1-y0)*q;
  const [px,py]=xy([x,y],m),rx=(5+29*q)*m.k,ry=(.9+2.1*q)*m.k;
  const a=(.07+.13*Math.pow(Math.sin(Math.PI*q),2))*(.5+.5*Math.sin(angle*.55)**2);
  ctx.save();ctx.translate(px,py);ctx.scale(rx,ry);
  const g=ctx.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'rgba('+color+','+a+')');g.addColorStop(1,'rgba('+color+',0)');ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
 }
}
function render(){
 if(!ctx||!w||!h)return;ctx.clearRect(0,0,w,h);
 const scene=portrait.matches?scenes.tall:scenes.wide,m=map(scene);
 const [mx,my]=xy(scene.moon,m),[lx,ly]=xy(scene.lantern,m);
 glow(mx,my,70*m.k,'210,199,246',.055+.025*Math.sin(elapsed*.7));
 glow(lx,ly,scene.lantern[2]*m.k,'255,192,113',.16+.055*Math.sin(elapsed*1.35)+.025*Math.sin(elapsed*3.1));
 glow(lx,ly+80*m.k,scene.lantern[2]*m.k,'246,184,102',.05+.022*Math.sin(elapsed*1.35));
 scene.lamps.forEach(([x,y,r],i)=>{
  const [px,py]=xy([x,y],m);
  const a=.12+.08*Math.sin(elapsed*1.7+i*.81)+.05*Math.sin(elapsed*.65+i*2.3);
  glow(px,py,r*m.k*1.3,'255,196,125',a);
 });
 scene.reflection.forEach((band,i)=>reflect(band,m,i));
}
function tick(now){
 if(paused)return;
 if(last)elapsed+=Math.min(.08,(now-last)/1000);
 last=now;if(now-lastDraw>=32){render();lastDraw=now}
 raf=requestAnimationFrame(tick);
}
function apply(){
 document.body.dataset.motion=paused?'paused':'playing';button.setAttribute('aria-pressed',String(paused));
 button.dataset.zh=paused?'恢复星光':'暂停星光';button.dataset.en=paused?'Resume starlight':'Pause starlight';
 button.textContent=translate(button.dataset.zh,button.dataset.en);cancelAnimationFrame(raf);last=0;lastDraw=0;
 if(!paused)raf=requestAnimationFrame(tick);
}
button.addEventListener('click',()=>{paused=!paused;apply()});
reduced.addEventListener('change',e=>{paused=e.matches;apply()});
document.addEventListener('market-language',()=>{button.textContent=translate(button.dataset.zh,button.dataset.en)});
addEventListener('resize',resize,{passive:true});portrait.addEventListener('change',resize);
resize();apply();
