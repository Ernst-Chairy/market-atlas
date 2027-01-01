"""Treasury TIC SLT table 1, Grand Total (99996), USD millions.

Monthly holdings at market value, net U.S. sales to foreign residents and
reported valuation changes are distinct observations. Residual is derived,
not a measured cash flow. Positive net sales denote foreign acquisition.
"""
import csv
import hashlib
import json
from pathlib import Path

ASSETS=("total","treas","agcy","corp","eqty")
METRICS=("pos","net","valchg")
COLS=("date",)+tuple(f"for_lt_{a}_{m}" for a in ASSETS for m in METRICS)
MONTHS=[f"{y}-{m:02}" for y in range(2023,2027) for m in range(1,13) if "2023-01"<=f"{y}-{m:02}"<="2026-10"]
SOURCE_SHA="a03b86f965c8dd3db3ec037bc451806e9a529bcd893c208d21e23a9a01c1589c"

def validate(rows):
    if [r[0] for r in rows] != MONTHS:
        raise ValueError("Expected contiguous monthly observations, Jan 2023 through Oct 2026")
    for i,r in enumerate(rows):
        if len(r)!=len(COLS):
            raise ValueError("Unexpected observation width")
        # The January 2023 holdings anchor has published n.a. net/valuation
        # fields. It is NOT a zero-flow observation and is never selectable.
        for j,v in enumerate(r[1:]):
            if i==0 and j%3:
                if v is not None:
                    raise ValueError("January baseline must preserve source n.a.")
            elif type(v) is not int:
                raise ValueError("Missing or malformed observation; do not replace with zero")
        if any(r[i]<0 for i in range(1,len(r),3)):
            raise ValueError("Negative position")
        for j in (range(1) if i==0 else range(3)):
            if r[1+j]!=sum(r[1+j+3*k] for k in range(1,5)):
                raise ValueError("Grand total differs from the four reported categories")
    return rows

def extract(source):
    raw=Path(source).read_bytes()
    if hashlib.sha256(raw).hexdigest()!=SOURCE_SHA:
        raise ValueError("Source vintage changed; review new release before rebuilding this snapshot")
    lines=list(csv.reader(raw.decode("utf-8-sig").splitlines(),delimiter="\t"))
    idx=next(i for i,r in enumerate(lines) if r and r[0]=="country")
    if tuple(lines[idx])!=("country","country_code")+COLS:
        raise ValueError("Unexpected SLT table header")
    rows=[]
    for r in lines[idx+1:]:
        if len(r)==len(lines[idx]) and r[1]=="99996" and r[2] in MONTHS:
            if r[0]!="Grand Total":
                raise ValueError("Unexpected country label")
            rows.append([r[2],*[None if v=="n.a." else int(v) for v in r[3:]]])
    return validate(sorted(rows,key=lambda x:x[0]))

def read_snapshot(path):
    with Path(path).open(newline="",encoding="utf-8") as f:
        reader=csv.reader(f)
        if tuple(next(reader))!=COLS:
            raise ValueError("Unexpected snapshot header")
        rows=[[r[0],*[None if v=="n.a." else int(v) for v in r[1:]]] for r in reader]
    return validate(rows)

def render_js(rows):
    return "// Treasury TIC SLT Table 1 Grand Total; USD millions; dated snapshot.\nexport const rows="+json.dumps(rows,ensure_ascii=False,separators=(",",":"))+";\n"

def write_outputs(rows,root):
    validate(rows)
    root=Path(root)
    with (root/"docs/assets/tic-monthly.csv").open("w",newline="",encoding="utf-8") as f:
        writer=csv.writer(f,lineterminator="\n")
        writer.writerow(COLS)
        writer.writerows([["n.a." if v is None else v for v in r] for r in rows])
    (root/"docs/assets/tic-data.mjs").write_text(render_js(rows),encoding="utf-8")

def period(rows,asset,start,end):
    """Inclusive transaction months; prior end-month holding is the baseline."""
    if asset not in ASSETS:
        raise ValueError("Unknown asset")
    dates=[r[0] for r in rows]
    if start not in dates or end not in dates:
        raise ValueError("Unknown observation month")
    i,j=dates.index(start),dates.index(end)
    if i<1 or i>j:
        raise ValueError("Period must have an earlier baseline and nonnegative length")
    k=1+ASSETS.index(asset)*3
    ledger=[]
    for n in range(i,j+1):
        prior=rows[n-1][k];closing,net,val=rows[n][k:k+3]
        change=closing-prior
        ledger.append(dict(date=rows[n][0],opening=prior,closing=closing,change=change,net=net,valuation=val,residual=change-net-val))
    opening,closing=ledger[0]["opening"],ledger[-1]["closing"]
    net=sum(r["net"] for r in ledger);valuation=sum(r["valuation"] for r in ledger)
    return dict(opening=opening,closing=closing,change=closing-opening,net=net,valuation=valuation,residual=closing-opening-net-valuation,ledger=ledger)
