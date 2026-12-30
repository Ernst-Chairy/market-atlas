"""Fictional daily-settled futures margin teaching model.

All prices are integer cents per unit and all cash amounts integer cents.
No exchange product, changing margins, fees, intraday moves or liquidation
price are represented. A failed call stops the simulation before another day.
"""
def _integer(v, low, high, name):
    if isinstance(v, bool) or not isinstance(v,int) or not low <= v <= high:
        raise ValueError(f"invalid {name}")
    return v

def simulate(prices, contracts=2, multiplier=50, initial=100000, maintenance=75000,
             side="long", cash_limit=None):
    """cash_limit is the cumulative *additional* cash available, not opening margin."""
    if not isinstance(prices,(list,tuple)) or not 2 <= len(prices) <= 21:
        raise ValueError("provide an opening quote and 1–20 settlement prices")
    for p in prices:
        _integer(p,1,1000000,"price")
    _integer(contracts,1,20,"contracts")
    _integer(multiplier,1,1000,"multiplier")
    _integer(initial,1,100000000,"initial margin")
    _integer(maintenance,1,initial,"maintenance margin")
    if side not in ("long","short"):
        raise ValueError("invalid side")
    if cash_limit is not None:
        _integer(cash_limit,0,100000000000,"additional cash limit")
    opening=initial*contracts
    floor=maintenance*contracts
    direction=1 if side=="long" else -1
    balance=opening
    total_pnl=0
    added=0
    rows=[dict(day=0,price=prices[0],pnl=0,before=opening,call=0,deposit=0,
               equity=opening,cumulative_pnl=0,cumulative_deposit=0,failed=False)]
    for i,(previous,price) in enumerate(zip(prices,prices[1:]),1):
        pnl=direction*(price-previous)*multiplier*contracts
        total_pnl+=pnl
        before=balance+pnl
        call=opening-before if before<floor else 0
        failed=cash_limit is not None and call>cash_limit-added
        deposit=0 if failed else call
        added+=deposit
        balance=before+deposit
        rows.append(dict(day=i,price=price,pnl=pnl,before=before,call=call,deposit=deposit,
                         equity=balance,cumulative_pnl=total_pnl,cumulative_deposit=added,
                         failed=failed))
        assert balance==opening+added+total_pnl
        if failed: break
    return dict(opening=opening,maintenance=floor,rows=rows,total_pnl=total_pnl,
                added=added,contributed=opening+added,equity=balance,
                completed=len(rows)==len(prices) and not rows[-1]["failed"])
