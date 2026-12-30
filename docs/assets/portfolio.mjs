// Synthetic long-only, two-asset model. Exact integer variance and stress numerators.
export function portfolio(weight,volA,volB,correlation,shockA,shockB){
 const values=[weight,volA,volB,correlation,shockA,shockB],limits=[[0,100],[0,100],[0,100],[-100,100],[-100,100],[-100,100]];
 if(values.some((v,i)=>!Number.isSafeInteger(v)||v<limits[i][0]||v>limits[i][1]))throw new RangeError('bounded integer percentages required');
 const x=weight*volA,y=(100-weight)*volB,a=100*x*x,b=100*y*y,c=2*correlation*x*y,variance_num=a+b+c;
 if(variance_num<0)throw new Error('variance must be nonnegative');
 return {variance_num,a_num:a,b_num:b,cov_num:c,volatility:Math.sqrt(variance_num/1e6),perfect_positive:(x+y)/100,stress_num:weight*shockA+(100-weight)*shockB};
}
export const scenarios=Object.freeze({balanced:[60,20,10,-50,-20,-10],together:[60,20,10,100,-20,-10],offset:[50,20,20,-100,-30,-30],concentrated:[100,20,10,0,-20,-10]});
