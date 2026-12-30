import {publicHost,preferenceCookie} from './locale.mjs';
const key='market-atlas-language';
const official=publicHost(location.hostname,location.protocol);
const routeLanguage=()=>/^\/zh(?:\/|$)/.test(location.pathname)?'zh':'en';
let lang=routeLanguage();
export function language(){return lang}
export function translate(zh,en){return lang==='en'?en:zh}
function apply(){
 document.documentElement.lang=lang==='zh'?'zh-Hans':'en';
 for(const el of document.querySelectorAll('[data-zh][data-en]')) el.textContent=el.dataset[lang];
 for(const el of document.querySelectorAll('[data-aria-zh][data-aria-en]')) el.setAttribute('aria-label',el.dataset[lang==='zh'?'ariaZh':'ariaEn']);
 const button=document.querySelector('#language');
 button.textContent=lang==='zh'?'English':'中文';
 button.setAttribute('aria-label',lang==='zh'?'Switch to English':'切换为中文');
 for(const a of document.querySelectorAll('a[href]')){
  const raw=a.getAttribute('href');if(/^https:\/\/(?:www\.)?light-year\.space\/(?:zh\/)?$/.test(raw))a.href=raw.replace(/(?:zh\/)?$/,'')+(lang==='zh'?'zh/':'');
 }
 const canonical=document.querySelector('link[rel=canonical]');
 if(canonical)canonical.href='https://finance.light-year.space'+location.pathname;
}
function refresh(){const next=routeLanguage();if(next!==lang){lang=next;apply();document.dispatchEvent(new Event('market-language'))}}
document.querySelector('#language').addEventListener('click',()=>{
 lang=lang==='zh'?'en':'zh';
 const route=lang==='zh'?'/zh'+location.pathname:location.pathname.slice(3)||'/';
 const next=route.replace(/\/index\.html$/,'/')+location.search+location.hash;
 try{if(official)document.cookie=preferenceCookie(lang)}catch{}
 try{localStorage.setItem(key,lang)}catch{}
 // Preserve the laboratory's current inputs and calculations across language switches.
 history.replaceState(history.state,'',next);
 apply();document.dispatchEvent(new Event('market-language'));
});
addEventListener('pageshow',refresh);
addEventListener('popstate',refresh);
apply();
