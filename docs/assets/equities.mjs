// Synthetic, split-adjusted single-stock illustration. Exact BigInt fractions.
const gcd=(a,b)=>b===0n?(a<0n?-a:a):gcd(b,a%b);
function f(n,d=1n){n=BigInt(n);d=BigInt(d);if(d===0n)throw Error('zero denominator');if(d<0n){n=-n;d=-d}const g=gcd(n,d);return[n/g,d/g]}
const add=(a,b)=>f(a[0]*b[1]+b[0]*a[1],a[1]*b[1]),mul=(a,b)=>f(a[0]*b[0],a[1]*b[1]),div=(a,b)=>f(a[0]*b[1],a[1]*b[0]);
const fmt=([n,d])=>d===1n?String(n):String(n)+'/'+String(d);
const ret=(value,opening)=>add(div(value,opening),f(-1));
function integer(v,lo,hi,name){if(!Number.isSafeInteger(v)||v<lo||v>hi)throw Error('invalid '+name);return v}
const row=(price,dividend=0,split_new=1,split_old=1)=>({price,dividend,split_new,split_old});
export const scenarios=[
 {id:'split-dividend',initial_shares:10,rows:[row(10000),row(9800,200),row(4900,0,2,1),row(5200,50)]},
 {id:'falling',initial_shares:10,rows:[row(10000),row(9000,1000),row(4500)]},
 {id:'reverse',initial_shares:12,rows:[row(2000),row(6000,0,1,3),row(6300,300)]},
 {id:'same-day',initial_shares:6,rows:[row(10000),row(6500,150,3,2)]}
];
export function compare({rows,initial_shares=10}){
 if(!Array.isArray(rows)||rows.length<2||rows.length>21)throw Error('provide opening row and 1–20 sessions');
 integer(initial_shares,1,10000,'opening shares');
 rows.forEach((r,i)=>{
  if(!r||Object.keys(r).sort().join(',')!=='dividend,price,split_new,split_old')throw Error('each row requires price, dividend, split_new and split_old');
  integer(r.price,1,1000000,'price');integer(r.dividend,0,1000000,'dividend');
  integer(r.split_new,1,100,'split numerator');integer(r.split_old,1,100,'split denominator');
  if(i===0&&(r.dividend||r.split_new!==r.split_old))throw Error('opening row must not contain a corporate action');
 });
 let shares=f(initial_shares),reinvest_shares=f(initial_shares),cash=f(0);
 const opening=mul(shares,f(rows[0].price)),ledger=[];
 rows.forEach((r,day)=>{
  const split=f(r.split_new,r.split_old),price=f(r.price),dividend=f(r.dividend);
  shares=mul(shares,split);reinvest_shares=mul(reinvest_shares,split);
  const cash_payment=mul(shares,dividend),reinvest_payment=mul(reinvest_shares,dividend),bought=div(reinvest_payment,price);
  cash=add(cash,cash_payment);reinvest_shares=add(reinvest_shares,bought);
  const price_value=mul(shares,price),cash_value=add(price_value,cash),reinvest_value=mul(reinvest_shares,price);
  const values={day,price:r.price,dividend:r.dividend,split,shares,reinvest_shares,cash_payment,reinvest_payment,bought,cash,price_value,cash_value,reinvest_value,price_return:ret(price_value,opening),cash_return:ret(cash_value,opening),reinvest_return:ret(reinvest_value,opening)};
  ledger.push(Object.fromEntries(Object.entries(values).map(([k,v])=>[k,Array.isArray(v)?fmt(v):v])));
 });
 return{opening:fmt(opening),rows:ledger};
}
