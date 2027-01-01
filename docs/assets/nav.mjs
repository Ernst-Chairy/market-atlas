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
