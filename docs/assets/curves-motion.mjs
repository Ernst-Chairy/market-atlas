import {language,translate} from './lang.mjs';
const atmosphere=document.getElementById('yield-atmosphere');
const button=document.getElementById('curve-motion');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let paused=reduced.matches;
function apply(){
 document.body.dataset.motion=paused?'paused':'playing';
 if(paused)atmosphere.pauseAnimations();else atmosphere.unpauseAnimations();
 button.setAttribute('aria-pressed',String(paused));
 button.dataset.zh=paused?'恢复光流':'暂停光流';
 button.dataset.en=paused?'Resume light flow':'Pause light flow';
 button.textContent=translate(button.dataset.zh,button.dataset.en);
}
button.addEventListener('click',()=>{paused=!paused;apply()});
reduced.addEventListener('change',e=>{paused=e.matches;apply()});
document.addEventListener('market-language',apply);
apply();
