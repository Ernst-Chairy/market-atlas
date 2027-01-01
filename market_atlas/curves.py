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

ANNUAL = {
    2025: ("cf2fa3da7f160384b63d2ead698532b1d76cd9f789ce4911e2304db85b14e6d5", 249, dt.date(2025,1,2), dt.date(2025,12,31)),
    2026: ("2ca0e9841bcb371989dee08a9734464fbb96f64741e3e222b7c932aadec73ac4", 250, dt.date(2026,1,2), dt.date(2026,12,31)),
}
def checked(path,digest,count,start,end,fmt):
    path=Path(path)
    if hashlib.sha256(path.read_bytes()).hexdigest()!=digest:
        raise ValueError("Source differs from documented snapshot; re-audit before use")
    with path.open(newline="",encoding="utf-8-sig") as f:
        days={}
        for row in csv.DictReader(f):
            day=dt.datetime.strptime(row["Date"],fmt).date()
            if day in days:raise ValueError("Duplicate date")
            days[day]=row
    if len(days)!=count or min(days)!=start or max(days)!=end:raise ValueError("Unexpected source range")
    return days
def extract_daily(archive,annual_2025,annual_2026):
    days=checked(archive,SOURCE_SHA256,8757,dt.date(1990,1,2),dt.date(2024,12,31),"%m/%d/%y")
    days={d:r for d,r in days.items() if 2022<=d.year<=2024}
    for y,path in [(2025,annual_2025),(2026,annual_2026)]:
        digest,count,start,end=ANNUAL[y]
        new=checked(path,digest,count,start,end,"%m/%d/%Y")
        if days.keys() & new.keys():raise ValueError("Overlapping source years")
        days.update(new)
    result=[]
    for day,row in sorted(days.items()):
        rates=[]
        for k in TENORS:
            b=Decimal(row[k])*100
            if not b.is_finite() or b!=int(b) or b<0:raise ValueError("Missing or inexact nominal yield")
            rates.append(int(b))
        result.append([day.isoformat(),*rates])
    if len(result)!=1248:raise ValueError("Incomplete daily observation set")
    return result
def month_end(daily):
    last={}
    for row in daily:last[row[0][:7]]=row
    return list(last.values())
def extract(archive,annual_2025,annual_2026):
    return month_end(extract_daily(archive,annual_2025,annual_2026))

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

def write_outputs(daily,root):
    root=Path(root)
    monthly=month_end(daily)
    if len(monthly)!=60:raise ValueError("Incomplete monthly observation set")
    for name,rows in [('daily',daily),('monthly',monthly)]:
        csv_path=root/f"docs/assets/treasury-{name}.csv"
        with csv_path.open("w",newline="",encoding="utf-8") as f:
            writer=csv.writer(f,lineterminator="\n");writer.writerow(FIELDS);writer.writerows(rows)
    (root/"docs/assets/treasury-data.mjs").write_text(render_js(monthly),encoding="utf-8")
    (root/"docs/assets/treasury-daily-data.mjs").write_text(render_js(daily),encoding="utf-8")
