// Independent hypothetical purchased calls and puts at expiration; integer cents.
export function options(spot,strike,callPremium,putPremium,multiplier){
 const values=[spot,strike,callPremium,putPremium,multiplier],bounds=[[0,1000000],[1,1000000],[1,1000000],[1,1000000],[1,1000]];
 if(values.some((v,i)=>!Number.isSafeInteger(v)||v<bounds[i][0]||v>bounds[i][1]))throw new RangeError('invalid hypothetical amount');
 const call=Math.max(spot-strike,0),put=Math.max(strike-spot,0);
 return {call_intrinsic:call,put_intrinsic:put,call_net:(call-callPremium)*multiplier,put_net:(put-putPremium)*multiplier,call_cost:callPremium*multiplier,put_cost:putPremium*multiplier,call_break_even:strike+callPremium,put_break_even:putPremium<=strike?strike-putPremium:null};
}
export const scenarios=Object.freeze({at:[10000,10000,600,400,100],inMoney:[10400,10000,600,400,100],rise:[12000,10000,600,400,100],fall:[9000,10000,600,400,100]});
export function cents(s){if(!/^\d{1,5}(?:\.\d{1,2})?$/.test(s))throw new RangeError('Use decimal dollars');const [a,b='']=s.split('.');return Number(a)*100+Number(b.padEnd(2,'0'))}
