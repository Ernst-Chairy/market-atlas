// Independent mast presentation only. Native language and original home
// disclosure handling remain in lang.mjs and home-motion.mjs.
const mast=document.querySelector('.market-nav');
if(mast){
  const refresh=()=>{mast.classList.toggle('nav-scrolled',scrollY>20);mast.classList.toggle('nav-expanded',Boolean(mast.querySelector('#menu-toggle[aria-expanded="true"],details[open]')))};
  addEventListener('scroll',refresh,{passive:true});mast.addEventListener('toggle',refresh,true);
  const menu=mast.querySelector('#menu-toggle');if(menu)new MutationObserver(refresh).observe(menu,{attributes:true,attributeFilter:['aria-expanded']});
  // Only the existing overview disclosure changes its mobile presentation.
  // Native room headers remain their original compact visible link rows.
  const fold=mast.querySelector('#nav');
  if(menu&&fold){
    const narrow=matchMedia('(max-width:900px)');
    const fit=()=>{
      fold.inert=narrow.matches&&!fold.classList.contains('open');
      if(narrow.matches)fold.style.setProperty('--market-menu-height',`${fold.scrollHeight}px`);
      else fold.style.removeProperty('--market-menu-height');
    };
    new MutationObserver(()=>requestAnimationFrame(fit)).observe(fold,{attributes:true,attributeFilter:['class']});
    fold.addEventListener('toggle',()=>requestAnimationFrame(fit),true);
    narrow.addEventListener('change',fit);addEventListener('resize',fit,{passive:true});
    document.fonts.ready.then(fit);fit();
    document.addEventListener('keydown',event=>{
      if(event.key==='Escape'&&narrow.matches&&fold.contains(document.activeElement))menu.focus();
    },true);
  }
  refresh();
}

// A deterministic HTML fallback remains usable without scripts; the live year
// follows the visitor's calendar independently of the build date or locale.
for(const year of document.querySelectorAll('footer [data-copyright-year]')){
  const current=String(new Date().getFullYear());
  year.textContent=current;year.dateTime=current;
}

// The mast remains transparent. Its reading edge cuts scrolling foreground,
// never the separate fixed world/canvas or the home painting on the body.
// No scroll container, layout or native control is replaced.
if(mast&&window.CSS?.supports?.('clip-path','inset(1px)')){
  const body=document.body,root=document.documentElement;
  const main=body.querySelector(':scope > main');
  // All nine labs have a separate body-level fixed world (or SVG atmosphere).
  // The home painting is body-level too. Clip only the actual foreground.
  const foreground=[...main?.children||[],...body.querySelectorAll(':scope > footer')].flatMap(el=>{
    // Grid wrappers have no paint of their own. Cut each chamber, rather
    // than creating an ancestor backdrop root that changes panel blurring.
    if(el.matches('.hero'))return [...el.querySelectorAll('.hero-copy > *, .scene-caption')];
    return el.matches('.work,.curve-plots,.numbers')?[...el.children]:[el];
  }).filter(el=>!el.matches('noscript,script'));
  const cuts=new Map();
  let frame=0,focusFrame=0,lastEdge=-1;
  const edge=()=>Math.max(0,mast.getBoundingClientRect().bottom);
  const expanded=()=>Boolean(mast.querySelector('#menu-toggle[aria-expanded="true"]'));
  function clip(el,amount,hidden=false){
    if((cuts.get(el)||0)===amount&&el.hasAttribute('data-market-reading-hidden')===hidden)return;
    el.toggleAttribute('data-market-reading-hidden',hidden);
    if(amount>0){
      el.setAttribute('data-market-reading-edge','');
      el.style.setProperty('--market-reading-cut',amount+'px');cuts.set(el,amount);
    }else{
      el.removeAttribute('data-market-reading-edge');
      el.style.removeProperty('--market-reading-cut');cuts.delete(el);
    }
  }
  function fit(){
    frame=0;
    const boundary=edge();
    if(lastEdge!==Math.ceil(boundary)){
      lastEdge=Math.ceil(boundary);
      root.style.setProperty('--market-reading-edge',lastEdge+'px');
    }
    // A disclosed mobile menu keeps its established natural push-down flow.
    // Do not cut an open native dialog/popover or a focused individual control.
    if(expanded()||scrollY<=1||boundary<=0||boundary>=innerHeight/2){
      for(const el of [...cuts.keys()])clip(el,0);return;
    }
    const active=document.activeElement;
    const isControl=active?.matches('button,a,input,select,textarea,summary,[tabindex]:not([tabindex="-1"]),[contenteditable="true"]');
    const focus=isControl&&active.getBoundingClientRect();
    const modal=document.querySelector('dialog[open],[role="dialog"][aria-modal="true"]:not([hidden])');
    const popover=CSS.supports('selector(:popover-open)')&&document.querySelector(':popover-open');
    const amounts=foreground.map(el=>{
      const r=el.getBoundingClientRect();
      const focused=isControl&&el.contains(active)&&focus.bottom>0&&focus.top<boundary;
      const overlay=(modal&&el.contains(modal))||(popover&&el.contains(popover));
      // Ceil the actual mast bottom: no subpixel sliver of text in the nav.
      const amount=!focused&&!overlay&&r.bottom>0&&r.top<boundary?Math.max(0,Math.min(Math.ceil(r.height),Math.ceil(boundary-r.top))):0;
      return [el,amount,amount>0&&r.bottom<=boundary];
    });
    for(const [el,amount,hidden] of amounts)clip(el,amount,hidden);
  }
  function queue(){if(!frame)frame=requestAnimationFrame(fit)}
  body.addEventListener('focusin',event=>{
    const target=event.target;
    if(!foreground.some(el=>el.contains(target)))return;
    if(!target.matches('button,a,input,select,textarea,summary,[tabindex],[contenteditable="true"]'))return;
    if(focusFrame)cancelAnimationFrame(focusFrame);
    focusFrame=requestAnimationFrame(()=>{
      focusFrame=0;
      if(expanded()||target!==document.activeElement)return;
      const r=target.getBoundingClientRect(),boundary=edge();
      // Only reveal a newly focused control that has landed beneath the mast.
      // Ordinary reading and manual scroll are never moved.
      if(r.bottom>0&&r.top<boundary+6&&boundary<innerHeight/2)
        scrollBy({top:r.top-boundary-8,behavior:'instant'});
      queue();
    });
    queue();
  });
  body.addEventListener('focusout',queue);
  body.addEventListener('toggle',queue,true);
  body.addEventListener('close',queue,true);
  addEventListener('scroll',queue,{passive:true});addEventListener('resize',queue,{passive:true});
  addEventListener('pageshow',queue);addEventListener('hashchange',queue);
  document.addEventListener('market-language',queue);
  new MutationObserver(queue).observe(mast,{attributes:true,subtree:true,attributeFilter:['aria-expanded','open','class']});
  if('ResizeObserver' in window){const observer=new ResizeObserver(queue);observer.observe(mast);foreground.forEach(el=>observer.observe(el))}
  document.fonts?.ready.then(queue);queue();
}
