import {translate} from './lang.mjs';

const canvas=document.getElementById('bond-time-lights'),ctx=canvas.getContext('2d');
const paint=document.querySelector('.bond-time-paint'),button=document.getElementById('bond-time-motion');
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),portrait=matchMedia('(orientation: portrait)');
// Hand-traced highlights follow the fictional instrument and its lanterns.
// They are neither a real astronomical clock nor bond cash-flow data.
const landscape={
 size:[1672,941],moon:[.804,.043],center:[.827,.376],
 rings:[
  {color:'235,202,151',speed:.13,phase:.08,points:[[.828,.198],[.884,.199],[.917,.240],[.934,.297],[.939,.374],[.921,.454],[.882,.511],[.829,.547],[.781,.526],[.747,.475],[.731,.402],[.738,.314],[.761,.243],[.795,.209],[.828,.198]]},
  {color:'203,226,255',speed:.19,phase:.27,points:[[.751,.468],[.784,.416],[.823,.364],[.862,.320],[.9,.284],[.916,.266],[.908,.285],[.881,.325],[.844,.376],[.809,.421],[.773,.455],[.751,.468]]}
 ],
 lamps:[[.728,.753,20],[.766,.739,23],[.801,.724,27],[.836,.713,28],[.879,.686,36],[.916,.654,42],[.971,.582,56]],
 rays:[[.777,.10],[.722,.31],[.666,.55]]
};
// Portrait coordinates are calibrated to the independently painted tall room.
const vertical={
 size:[1024,1536],moon:[.884,.073],center:[.652,.329],
 rings:[
  {color:'237,202,153',speed:.14,phase:.16,points:[[.654,.201],[.716,.207],[.77,.232],[.812,.269],[.825,.313],[.833,.351],[.794,.387],[.731,.413],[.654,.422],[.584,.402],[.533,.366],[.492,.324],[.48,.286],[.52,.245],[.585,.212],[.654,.201]]},
  {color:'205,225,248',speed:.16,phase:.55,points:[[.478,.312],[.522,.301],[.586,.289],[.651,.288],[.732,.292],[.802,.312],[.829,.331],[.79,.357],[.718,.38],[.649,.386],[.569,.385],[.508,.367],[.468,.347],[.478,.312]]}
 ],
 lamps:[[.239,.518,16],[.302,.51,18],[.363,.502,21],[.453,.487,23],[.536,.469,30],[.646,.43,40],[.927,.329,57]],
 rays:[[.849,.119],[.703,.314],[.487,.55]]
};
let paused=reduced.matches,raf=0,last=0,lastPaint=0,elapsed=0,w=0,h=0,dpr=1;
function resize(){
 w=innerWidth;h=innerHeight;dpr=Math.min(devicePixelRatio||1,2);
 canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
 if(!ctx)return;
 ctx.setTransform(dpr,0,0,dpr,0,0);render();
}
function map(scene){
 const box=paint.getBoundingClientRect(),[iw,ih]=scene.size,k=Math.max(box.width/iw,box.height/ih);
 const x=portrait.matches?.88:1;return {x:box.left+(box.width-iw*k)*x,y:box.top+(box.height-ih*k)/2,width:iw*k,height:ih*k,k};
}
function xy(p,m){return[m.x+p[0]*m.width,m.y+p[1]*m.height]}
function point(points,t){
 const u=Math.max(0,Math.min(.999999,t))*(points.length-1),i=Math.floor(u),f=u-i;
 const a=points[(i-1+points.length-1)%(points.length-1)],b=points[i],c=points[i+1],d=points[(i+2)%(points.length-1)];
 return [0,1].map(j=>.5*(2*b[j]+(-a[j]+c[j])*f+(2*a[j]-5*b[j]+4*c[j]-d[j])*f*f+(-a[j]+3*b[j]-3*c[j]+d[j])*f*f*f));
}
function glow(x,y,r,col,alpha){
 if(x+r<0||x-r>w||y+r<0||y-r>h)return;
 const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba('+col+','+alpha+')');g.addColorStop(.32,'rgba('+col+','+(alpha*.43)+')');g.addColorStop(1,'rgba('+col+',0)');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
}
function ring(route,m){
 const q=(elapsed*route.speed+route.phase)%1,k=Math.max(.7,Math.min(1.4,m.k)),span=.15;
 for(let j=0;j<32;j++){
  const f=j/32,a=(q-span+f*span+1)%1,b=(q-span+(j+1)/32*span+1)%1;
  if(b<a)continue;
  const from=xy(point(route.points,a),m),to=xy(point(route.points,b),m);
  const opacity=.42*f*f;
  ctx.lineCap='round';ctx.strokeStyle='rgba('+route.color+','+opacity+')';ctx.lineWidth=3.2*k;
  ctx.beginPath();ctx.moveTo(...from);ctx.lineTo(...to);ctx.stroke();
  ctx.strokeStyle='rgba(250,242,224,'+opacity*.9+')';ctx.lineWidth=.9*k;ctx.beginPath();ctx.moveTo(...from);ctx.lineTo(...to);ctx.stroke();
 }
 const [x,y]=xy(point(route.points,q),m);glow(x,y,38*k,route.color,.21);glow(x,y,7*k,route.color,.67);
}
function render(){
 if(!ctx||!w||!h)return;
 ctx.clearRect(0,0,w,h);const scene=portrait.matches?vertical:landscape,m=map(scene);
 const [mx,my]=xy(scene.moon,m),[cx,cy]=xy(scene.center,m);
 glow(mx,my,96*m.k,'206,227,255',.065+.043*Math.sin(elapsed*.81));
 glow(cx,cy,62*m.k,'246,211,154',.065+.035*Math.sin(elapsed*1.12+1.5));
 scene.rings.forEach(r=>ring(r,m));
 // A gentle, successive warm highlight through the painted lantern procession.
 const n=scene.lamps.length;
 scene.lamps.forEach(([x,y,r],i)=>{
  const phase=(elapsed*1.21)%Math.max(1,n),dist=Math.min(Math.abs(phase-i),Math.abs(phase-i+n),Math.abs(phase-i-n));
  const [px,py]=xy([x,y],m),amplitude=.085+.15*Math.exp(-dist*dist*1.9)+.018*Math.sin(elapsed*2+i*.7);
  glow(px,py,r*m.k*1.4,'255,199,115',amplitude);glow(px,py+r*m.k*2.5,r*m.k*1.4,'245,200,134',amplitude*.32);
 });
 // Sparse silver dust drifts down the existing moonshaft. Tiny, non-flashing.
 if(scene.rays.length===3){
  for(let i=0;i<13;i++){
   const q=(elapsed*.075+i*.083)%1,u=1-q,offset=Math.sin(i*5.1+elapsed*.14)*(.016+.012*q);
   const [x,y]=xy([u*u*scene.rays[0][0]+2*u*q*scene.rays[1][0]+q*q*scene.rays[2][0]+offset,u*u*scene.rays[0][1]+2*u*q*scene.rays[1][1]+q*q*scene.rays[2][1]],m);
   glow(x,y,(2.1+i%3*.7)*m.k,'204,225,250',.26*Math.sin(Math.PI*q));
  }
 }
}
function tick(now){
 if(paused)return;
 if(last)elapsed+=Math.min(.08,(now-last)/1000);
 last=now;if(now-lastPaint>=32){render();lastPaint=now}raf=requestAnimationFrame(tick);
}
function apply(){
 document.body.dataset.motion=paused?'paused':'playing';
 button.setAttribute('aria-pressed',String(paused));
 button.dataset.zh=paused?'恢复星时':'暂停星时';button.dataset.en=paused?'Resume starlight':'Pause starlight';
 button.textContent=translate(button.dataset.zh,button.dataset.en);
 cancelAnimationFrame(raf);last=0;lastPaint=0;if(!paused)raf=requestAnimationFrame(tick);
}
button.addEventListener('click',()=>{paused=!paused;apply()});
reduced.addEventListener('change',e=>{paused=e.matches;apply()});
document.addEventListener('market-language',()=>{button.textContent=translate(button.dataset.zh,button.dataset.en)});
addEventListener('resize',resize,{passive:true});portrait.addEventListener('change',resize);
resize();apply();
