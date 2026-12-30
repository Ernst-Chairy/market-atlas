// Same preference contract as the Light-Year portal, without any runtime
// dependency on the independently deployed main repository.
const isLocale = v=>v==='zh'||v==='en'||v==='zh-CN';
const internal = v=>v==='en'?'en':'zh';
export const publicHost = (hostname,protocol)=>protocol==='https:'&&
  (hostname==='light-year.space'||hostname.endsWith('.light-year.space'));
export function chooseLanguage({cookie='',stored=null,primary='',official=false}={}){
 const value=cookie.split(';').map(x=>x.trim()).find(x=>x.startsWith('ly_language='))?.slice(12);
 if(official&&isLocale(value))return internal(value);
 if(isLocale(stored))return internal(stored);
 return /^zh(?:[-_]|$)/i.test(primary)?'zh':'en';
}
export const preferenceCookie = lang=>'ly_language='+(lang==='en'?'en':'zh-CN')+
 '; Domain=light-year.space; Path=/; Max-Age=31536000; SameSite=Lax; Secure';
