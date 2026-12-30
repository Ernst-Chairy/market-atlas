"""Two-asset educational variance model; all inputs are hypothetical integer percentages."""
from math import sqrt

def portfolio(weight, vol_a, vol_b, correlation, shock_a, shock_b):
    values=(weight,vol_a,vol_b,correlation,shock_a,shock_b)
    limits=((0,100),(0,100),(0,100),(-100,100),(-100,100),(-100,100))
    if any(type(v) is not int or not lo<=v<=hi for v,(lo,hi) in zip(values,limits)):
        raise ValueError("Use bounded integer percentages; correlation is in hundredths.")
    x,y=weight*vol_a,(100-weight)*vol_b
    # Percent-squared terms multiplied by 1e6 so the variance numerator is exact.
    a,b,c=100*x*x,100*y*y,2*correlation*x*y
    var=a+b+c
    assert var>=0
    return {"variance_num":var, "a_num":a,"b_num":b,"cov_num":c,
            "volatility":sqrt(var/1_000_000),"perfect_positive":(x+y)/100,
            "stress_num":weight*shock_a+(100-weight)*shock_b}
