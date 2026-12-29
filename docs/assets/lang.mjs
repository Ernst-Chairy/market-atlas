let lang='zh';
try {lang=localStorage.getItem('market-atlas-language')==='en'?'en':'zh'}catch{}
export function language(){return lang}
export function translate(zh,en){return lang==='en'?en:zh}
function apply(){
 document.documentElement.lang=lang==='zh'?'zh-Hans':'en';
 for(const el of document.querySelectorAll('[data-zh][data-en]')) el.textContent=el.dataset[lang];
 for(const el of document.querySelectorAll('[data-aria-zh][data-aria-en]')) el.setAttribute('aria-label',el.dataset[lang==='zh'?'ariaZh':'ariaEn']);
 document.querySelector('#language').textContent=lang==='zh'?'English':'中文';
}
document.querySelector('#language').addEventListener('click',()=>{lang=lang==='zh'?'en':'zh';try{localStorage.setItem('market-atlas-language',lang)}catch{};apply();document.dispatchEvent(new Event('market-language'))});
apply();
