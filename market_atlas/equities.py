"""Synthetic single-stock price return versus cash and reinvested dividends.

Prices/dividends are integer cents per share; split is new/old shares. From
session 1 onward, apply split first, then credit dividends per post-split share
at session close, then (only in reinvestment portfolio) buy fractional shares
at that close. No taxes, fees, cash yield, trading frictions, or real prices.
Quantities and values are serialized as exact reduced rational strings.
"""
from fractions import Fraction

def checked_int(v, lo, hi, name):
    if type(v) is not int or not lo <= v <= hi:
        raise ValueError(f"invalid {name}")
    return v

def serialize(value):
    return str(Fraction(value))

def compare(rows, initial_shares=10):
    if not isinstance(rows,(list,tuple)) or not 2 <= len(rows) <= 21:
        raise ValueError("provide opening row and 1–20 sessions")
    checked_int(initial_shares,1,10000,"opening shares")
    for i, row in enumerate(rows):
        if not isinstance(row,dict) or set(row) != {"price","dividend","split_new","split_old"}:
            raise ValueError("each row requires price, dividend, split_new and split_old")
        checked_int(row["price"],1,1000000,"price")
        checked_int(row["dividend"],0,1000000,"dividend")
        checked_int(row["split_new"],1,100,"split numerator")
        checked_int(row["split_old"],1,100,"split denominator")
        if i == 0 and (row["dividend"] or row["split_new"] != row["split_old"]):
            raise ValueError("opening row must not contain a corporate action")
    shares = Fraction(initial_shares)
    reinvest_shares = Fraction(initial_shares)
    cash = Fraction(0)
    base = shares * rows[0]["price"]
    ledger = []
    for i, row in enumerate(rows):
        ratio=Fraction(row["split_new"],row["split_old"])
        shares*=ratio
        reinvest_shares*=ratio
        cash_payment=shares*row["dividend"]
        reinvest_payment=reinvest_shares*row["dividend"]
        bought=reinvest_payment/row["price"]
        cash+=cash_payment
        reinvest_shares+=bought
        price_value=shares*row["price"]
        cash_value=price_value+cash
        reinvest_value=reinvest_shares*row["price"]
        values=dict(day=i,price=row["price"],dividend=row["dividend"],split=ratio,
                    shares=shares,reinvest_shares=reinvest_shares,
                    cash_payment=cash_payment,reinvest_payment=reinvest_payment,
                    bought=bought,cash=cash,price_value=price_value,
                    cash_value=cash_value,reinvest_value=reinvest_value,
                    price_return=price_value/base-1,cash_return=cash_value/base-1,
                    reinvest_return=reinvest_value/base-1)
        ledger.append({k:v if k in ("day","price","dividend") else serialize(v) for k,v in values.items()})
    return {"opening":serialize(base),"rows":ledger}
