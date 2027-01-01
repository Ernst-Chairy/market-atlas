"""Five selected, non-overlapping individual SLT reporting locations, USD million.
Not ultimate beneficial ownership. Keep published total even when rounded
components differ by one million. The selection is not exhaustive or ranked.
"""
import csv
import hashlib
import json
from pathlib import Path
from .tic import COLS, MONTHS, SOURCE_SHA, period

LOCATIONS = {
    "13005": "United Kingdom",
    "42609": "Japan",
    "41408": "China, Mainland",
    "11703": "Luxembourg",
    "36137": "Cayman Islands",
}

def validate(data):
    if list(data) != list(LOCATIONS):
        raise ValueError("Unexpected reporting locations")
    for code, rows in data.items():
        if [r[0] for r in rows] != MONTHS:
            raise ValueError("Missing or duplicate month")
        for i, row in enumerate(rows):
            if len(row) != len(COLS):
                raise ValueError("Unexpected observation width")
            for j, value in enumerate(row[1:]):
                if i == 0 and j % 3:
                    if value is not None:
                        raise ValueError("January transactions/valuation must be n.a.")
                elif type(value) is not int:
                    raise ValueError("Missing or malformed observation")
                elif j % 3 == 0 and value < 0:
                    raise ValueError("Negative holdings")
            for j in range(1 if i == 0 else 3):
                difference = row[1+j] - sum(row[1+j+3*k] for k in range(1,5))
                expected = -1 if code == "11703" and row[0] in ("2023-08","2025-12") and j == 0 else 0
                if difference != expected:
                    raise ValueError("Unexpected published class-total difference")
    return data

def extract(source):
    raw = Path(source).read_bytes()
    if hashlib.sha256(raw).hexdigest() != SOURCE_SHA:
        raise ValueError("Source vintage changed; review before rebuilding")
    lines = list(csv.reader(raw.decode("utf-8-sig").splitlines(),delimiter="\t"))
    idx = next(i for i,r in enumerate(lines) if r and r[0] == "country")
    if tuple(lines[idx]) != ("country","country_code")+COLS:
        raise ValueError("Unexpected SLT table header")
    data = {code: [] for code in LOCATIONS}
    for row in lines[idx+1:]:
        if len(row) == len(lines[idx]) and row[1] in data and row[2] in MONTHS:
            if row[0] != LOCATIONS[row[1]]:
                raise ValueError("Unexpected reporting-location label")
            data[row[1]].append([row[2],*[None if v=="n.a." else int(v) for v in row[3:]]])
    return validate({code:sorted(rows,key=lambda r:r[0]) for code,rows in data.items()})

def render_js(data):
    return "// Treasury TIC SLT Table 1, five selected reporting locations; USD millions.\nexport const geographicRows="+json.dumps(data,separators=(",",":"))+";\n"

def read_snapshot(path):
    data={code:[] for code in LOCATIONS}
    with Path(path).open(newline="",encoding="utf-8") as f:
        reader=csv.reader(f)
        if tuple(next(reader)) != ("country","country_code")+COLS:
            raise ValueError("Unexpected header")
        for name,code,date,*values in reader:
            if LOCATIONS.get(code)!=name:
                raise ValueError("Unexpected reporting location")
            data[code].append([date,*[None if v=="n.a." else int(v) for v in values]])
    return validate(data)

def write_outputs(data,root):
    validate(data)
    assets=Path(root)/"docs/assets"
    with (assets/"tic-geography.csv").open("w",newline="",encoding="utf-8") as f:
        writer=csv.writer(f,lineterminator="\n")
        writer.writerow(("country","country_code")+COLS)
        for code,rows in data.items():
            writer.writerows([[LOCATIONS[code],code,r[0],*["n.a." if v is None else v for v in r[1:]]] for r in rows])
    (assets/"tic-geography-data.mjs").write_text(render_js(data),encoding="utf-8")
