// Original teaching model: standard periodic fixed-coupon bullet bond.
// Rates are percentages in user-facing inputs; shock is in basis points.
export function priceBond({face,coupon,years,frequency,yieldPct,shockBps=0}) {
  if (![face,coupon,years,frequency,yieldPct,shockBps].every(Number.isFinite) ||
      face<=0 || face>1e6 || coupon<0 || coupon>20 || !Number.isInteger(years) || years<1 || years>30 ||
      ![1,2].includes(frequency) || yieldPct< -2 || yieldPct>20 || shockBps< -300 || shockBps>300) {
    throw new RangeError('invalid bond inputs');
  }
  const m=frequency,n=years*m,y=yieldPct/100,delta=shockBps/10000,periodCoupon=face*coupon/100/m;
  const valuation=annualYield=>{
    const r=annualYield/m,discount=1+r;
    let price=0,weighted=0,curvature=0;
    const rows=[];
    for(let k=1;k<=n;k++){
      const principal=k===n?face:0,cf=periodCoupon+principal,pv=cf/discount**k,t=k/m;
      price+=pv;weighted+=t*pv;curvature+=k*(k+1)*pv/(m*m*discount*discount);
      rows.push({period:k,years:t,coupon:periodCoupon,principal,cash:cf,pv});
    }
    const macaulay=weighted/price,modified=macaulay/discount,convexity=curvature/price;
    return {price,macaulay,modified,convexity,rows};
  };
  const baseline=valuation(y),shocked=valuation(y+delta).price;
  const linear=-baseline.modified*delta*100;
  const quadratic=linear+0.5*baseline.convexity*delta*delta*100;
  return {...baseline,periodCoupon,shocked,dv01:baseline.price*baseline.modified/10000,
    exact:(shocked-baseline.price)/baseline.price*100,linear,quadratic,
    yieldAfter:yieldPct+shockBps/100,shockBps};
}
export const defaultBond={face:1000,coupon:4,years:5,frequency:2,yieldPct:4,shockBps:100};
