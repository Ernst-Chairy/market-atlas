// All monetary values are integer cents; synthetic settlements, not market data.
export const scenarios=[
 {id:'recovery',prices:[10000,9300,10000],contracts:2,multiplier:50,initial:100000,maintenance:75000,side:'long',cash_limit:null},
 {id:'quiet',prices:[10000,10100,10000],contracts:2,multiplier:50,initial:100000,maintenance:75000,side:'long',cash_limit:null},
 {id:'whipsaw',prices:[10000,10500,9000,10000],contracts:2,multiplier:50,initial:100000,maintenance:75000,side:'long',cash_limit:null},
 {id:'unfunded',prices:[10000,9300,10000],contracts:2,multiplier:50,initial:100000,maintenance:75000,side:'long',cash_limit:30000}
];
function integer(v,low,high,name){
 if(!Number.isSafeInteger(v)||v<low||v>high)throw Error('invalid '+name);
 return v;
}
export function simulate({prices,contracts=2,multiplier=50,initial=100000,maintenance=75000,side='long',cash_limit=null}){
 if(!Array.isArray(prices)||prices.length<2||prices.length>21)throw Error('provide an opening quote and 1–20 settlement prices');
 prices.forEach(p=>integer(p,1,1000000,'price'));
 integer(contracts,1,20,'contracts');integer(multiplier,1,1000,'multiplier');
 integer(initial,1,100000000,'initial margin');integer(maintenance,1,initial,'maintenance margin');
 if(!['long','short'].includes(side))throw Error('invalid side');
 if(cash_limit!==null)integer(cash_limit,0,100000000000,'additional cash limit');
 const opening=initial*contracts, floor=maintenance*contracts, direction=side==='long'?1:-1;
 let balance=opening,total_pnl=0,added=0;
 const rows=[{day:0,price:prices[0],pnl:0,before:opening,call:0,deposit:0,equity:opening,cumulative_pnl:0,cumulative_deposit:0,failed:false}];
 for(let i=1;i<prices.length;i++){
  const pnl=direction*(prices[i]-prices[i-1])*multiplier*contracts;
  total_pnl+=pnl;
  const before=balance+pnl,call=before<floor?opening-before:0;
  const failed=cash_limit!==null&&call>cash_limit-added;
  const deposit=failed?0:call;
  added+=deposit;balance=before+deposit;
  if(balance!==opening+added+total_pnl)throw Error('reconciliation');
  rows.push({day:i,price:prices[i],pnl,before,call,deposit,equity:balance,cumulative_pnl:total_pnl,cumulative_deposit:added,failed});
  if(failed)break;
 }
 return {opening,maintenance:floor,rows,total_pnl,added,contributed:opening+added,equity:balance,completed:rows.length===prices.length&&!rows.at(-1).failed};
}
