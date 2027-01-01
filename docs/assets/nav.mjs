// Independent mast presentation only. Native language and original home
// disclosure handling remain in lang.mjs and home-motion.mjs.
const mast=document.querySelector('.market-nav');
if(mast){
  const refresh=()=>{mast.classList.toggle('nav-scrolled',scrollY>20);mast.classList.toggle('nav-expanded',Boolean(mast.querySelector('#menu-toggle[aria-expanded="true"],details[open]')))};
  addEventListener('scroll',refresh,{passive:true});mast.addEventListener('toggle',refresh,true);
  const menu=mast.querySelector('#menu-toggle');if(menu)new MutationObserver(refresh).observe(menu,{attributes:true,attributeFilter:['aria-expanded']});
  refresh();
}

// A deterministic HTML fallback remains usable without scripts; the live year
// follows the visitor's calendar independently of the build date or locale.
for(const year of document.querySelectorAll('footer [data-copyright-year]')){
  const current=String(new Date().getFullYear());
  year.textContent=current;year.dateTime=current;
}
