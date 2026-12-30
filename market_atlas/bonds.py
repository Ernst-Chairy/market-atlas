"""Independent fixed-coupon bullet-bond teaching reference.

Evaluation on a coupon date, equally spaced cashflows, nominal annual yield
compounded by payment frequency, no default, tax, fees, calls or accrued interest.
Not a quoted bond or an investment recommendation.
"""
from math import isfinite

def value_bond(face, coupon, years, frequency, yield_pct, shock_bps=0):
    if (not all(isfinite(v) for v in (face,coupon,years,frequency,yield_pct,shock_bps))
        or not 0 < face <= 1_000_000 or not 0 <= coupon <= 20
        or int(years) != years or not 1 <= years <= 30 or frequency not in (1,2)
        or not -2 <= yield_pct <= 20 or not -300 <= shock_bps <= 300):
        raise ValueError("invalid bond inputs")
    n=int(years*frequency)
    c=face*coupon/100/frequency
    y=yield_pct/100
    delta=shock_bps/10000
    def present(rate):
        q=1+rate/frequency
        cashflows=[c if k<n else c+face for k in range(1,n+1)]
        pvs=[v*q**(-k) for k,v in enumerate(cashflows,1)]
        return pvs
    pvs=present(y)
    price=sum(pvs)
    macaulay=sum(k/frequency*v for k,v in enumerate(pvs,1))/price
    modified=macaulay/(1+y/frequency)
    convexity=sum(k*(k+1)*v for k,v in enumerate(pvs,1))/(price*frequency**2*(1+y/frequency)**2)
    shocked=sum(present(y+delta))
    linear=-modified*delta*100
    quadratic=linear+50*convexity*delta**2
    return dict(price=price,macaulay=macaulay,modified=modified,convexity=convexity,
                shocked=shocked,dv01=price*modified/10000,exact=(shocked-price)/price*100,
                linear=linear,quadratic=quadratic,periodCoupon=c)
