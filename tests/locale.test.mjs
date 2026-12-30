import test from 'node:test';
import assert from 'node:assert/strict';
import {chooseLanguage,publicHost,preferenceCookie} from '../docs/assets/locale.mjs';
test('Chinese locale defaults Chinese and all other primary languages fall back to English',()=>{
 for(const primary of ['zh-CN','zh-Hant-TW','zh-HK','ZH'])assert.equal(chooseLanguage({primary}),'zh');
 for(const primary of ['en-US','ja-JP','fr-FR',''])assert.equal(chooseLanguage({primary}),'en');
});
test('same-domain explicit preference beats legacy saved locale and device',()=>{
 assert.equal(chooseLanguage({cookie:'other=123; ly_language=en',stored:'zh',primary:'zh-CN',official:true}),'en');
 assert.equal(chooseLanguage({cookie:'ly_language=zh-CN',stored:'en',primary:'en-US',official:true}),'zh');
 assert.equal(chooseLanguage({cookie:'ly_language=en',primary:'zh-CN',official:false}),'zh');
 assert.equal(chooseLanguage({stored:'zh',primary:'en-US'}),'zh');
 assert.equal(chooseLanguage({cookie:'ly_language=invalid',primary:'en-US',official:true}),'en');
});
test('only legitimate HTTPS domains receive the locale cookie',()=>{
 assert.ok(publicHost('finance.light-year.space','https:'));
 assert.ok(!publicHost('fake-light-year.space','https:'));
 assert.ok(!publicHost('finance.light-year.space','http:'));
 assert.equal(preferenceCookie('zh'),'ly_language=zh-CN; Domain=light-year.space; Path=/; Max-Age=31536000; SameSite=Lax; Secure');
 assert.match(preferenceCookie('en'),/^ly_language=en;/);
});
