"""Reproducible extract of official Treasury constant-maturity par yields."""
import csv
import datetime as dt
from decimal import Decimal
import hashlib
import json
from pathlib import Path

SOURCE_URL = "https://home.treasury.gov/system/files/276/yield-curve-rates-1990-2024.csv"
SOURCE_SHA256 = "258a594eb64e9d21d9e8574b0b8580b0a5230dce56bb284ec6aa49a9a260897f"
TENORS = ("3 Mo", "6 Mo", "1 Yr", "2 Yr", "3 Yr", "5 Yr", "7 Yr", "10 Yr", "20 Yr", "30 Yr")
MONTHS = (3,6,12,24,36,60,84,120,240,360)
FIELDS = ("date",)+tuple(f"{m}m_bp" for m in MONTHS)

def extract(path):
    path = Path(path)
    if hashlib.sha256(path.read_bytes()).hexdigest()!=SOURCE_SHA256:
        raise ValueError("Archive differs from the documented snapshot; re-audit before use")
    with path.open(newline="",encoding="utf-8-sig") as stream:
        source=list(csv.DictReader(stream))
    days={}
    for row in source:
        date=dt.datetime.strptime(row["Date"],"%m/%d/%y").date()
        if date in days: raise ValueError("Duplicate date")
        days[date]=row
    if len(days)!=8757 or min(days)!=dt.date(1990,1,2) or max(days)!=dt.date(2024,12,31):
        raise ValueError("Unexpected source range")
    last={}
    for date,row in sorted(days.items()):
        if 2022<=date.year<=2024: last[(date.year,date.month)]=(date,row)
    result=[]
    for date,row in last.values():
        rates=[]
        for k in TENORS:
            b=Decimal(row[k])*100  # data are percent; store exact integral basis points
            if not b.is_finite() or b!=int(b): raise ValueError("Missing or inexact yield")
            rates.append(int(b))
        result.append([date.isoformat(),*rates])
    if len(result)!=36:raise ValueError("Incomplete monthly observation set")
    return result

def comparison(a,b):
    if len(a)!=11 or len(b)!=11:raise ValueError("Complete curves required")
    # A minus B; indices are exact across the fixed tenor schema.
    spread=lambda r:r[8]-r[4]
    return {"a10_2":spread(a),"b10_2":spread(b),"change":spread(a)-spread(b),
            "a10_3":a[8]-a[1],"b10_3":b[8]-b[1],
            "deltas":[x-y for x,y in zip(a[1:],b[1:])]}

def read_snapshot(path):
    with Path(path).open(newline="",encoding="utf-8") as f:
        reader=csv.reader(f)
        if tuple(next(reader))!=FIELDS:raise ValueError("Wrong tenor schema")
        return [[r[0],*(int(v) for v in r[1:])] for r in reader]

def render_js(rows):
    return "// Generated from the documented Treasury snapshot; do not edit by hand.\nexport const rows="+json.dumps(rows,separators=(",",":"))+";\n"

def write_outputs(rows, root):
    root=Path(root); csv_path=root/"docs/assets/treasury-monthly.csv"
    with csv_path.open("w",newline="",encoding="utf-8") as f:
        writer=csv.writer(f,lineterminator="\n");writer.writerow(FIELDS);writer.writerows(rows)
    (root/"docs/assets/treasury-data.mjs").write_text(render_js(rows),encoding="utf-8")
