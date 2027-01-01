"""Educational cash-equivalent expiration payoffs; integer cents, fictional inputs."""
def options(spot, strike, call_premium, put_premium, multiplier):
    values = (spot, strike, call_premium, put_premium, multiplier)
    bounds = ((0, 1_000_000), (1, 1_000_000), (1, 1_000_000), (1, 1_000_000), (1, 1000))
    if any(type(v) is not int or not lo <= v <= hi for v, (lo, hi) in zip(values, bounds)):
        raise ValueError("Use bounded integer cents and a positive integer multiplier.")
    call = max(spot-strike, 0)
    put = max(strike-spot, 0)
    return {"call_intrinsic":call, "put_intrinsic":put,
            "call_net":(call-call_premium)*multiplier, "put_net":(put-put_premium)*multiplier,
            "call_cost":call_premium*multiplier, "put_cost":put_premium*multiplier,
            "call_break_even":strike+call_premium,
            "put_break_even":strike-put_premium if put_premium<=strike else None}
