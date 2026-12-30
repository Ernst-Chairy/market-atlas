import {chooseLanguage,publicHost,preferenceCookie} from './locale.mjs';
const key='market-atlas-language';
const official=publicHost(location.hostname,location.protocol);
function read(){
 let stored=null,cookie='';try{stored=localStorage.getItem(key)}catch{}
 try{cookie=document.cookie||''}catch{}
 return chooseLanguage({cookie,stored,official,primary:navigator.languages?.[0]||navigator.language||''});
}
let lang=read();
export function language(){return lang}
export function translate(zh,en){return lang==='en'?en:zh}
function apply(){
 document.documentElement.lang=lang==='zh'?'zh-Hans':'en';
 for(const el of document.querySelectorAll('[data-zh][data-en]')) el.textContent=el.dataset[lang];
 for(const el of document.querySelectorAll('[data-aria-zh][data-aria-en]')) el.setAttribute('aria-label',el.dataset[lang==='zh'?'ariaZh':'ariaEn']);
 document.querySelector('#language').textContent=lang==='zh'?'English':'中文';
}
function refresh(){const next=read();if(next!==lang){lang=next;apply();document.dispatchEvent(new Event('market-language'))}}
document.querySelector('#language').addEventListener('click',()=>{
 lang=lang==='zh'?'en':'zh';
 try{if(official)document.cookie=preferenceCookie(lang)}catch{}
 try{localStorage.setItem(key,lang)}catch{}
 apply();
 document.dispatchEvent(new Event('market-language'));
});
addEventListener('pageshow',refresh);
addEventListener('storage',event=>{if(event.key===key)refresh()});
apply();
