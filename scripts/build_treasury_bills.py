"""Reproduce Treasury's published daily T-bill quote pairs from pinned CSVs."""
from pathlib import Path
import csv, datetime as dt, hashlib, io, json, sys
from decimal import Decimal

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / 'docs/assets'
TENORS = (4, 6, 8, 13, 17, 26, 52)
PINNED = {
    2022: ('4059b158b989b5bb4d295cc5e3356434bcceba44d89365e368a2aafbf2077859', 249),
    2023: ('ca4d73d5e9856391c06ef0b3ec252d950019b1a5db97c934d92d9569fc4ba87c', 250),
    2024: ('47cc8985d9474bbdaea37266ac5658f6b1b276d3310c54c7efd70358e80bc37b', 250),
    2025: ('aa024dfde7700a971b287d7cc8284fd8c34f4dd6c66cb009cf39f501be33b562', 249),
    2026: ('9ecd6599441f5aa477bedf40f2d87323c7c6aee6720b9c11e3bdaf0cf35edee6', 250),
}
QUOTE_TYPES = ('BANK DISCOUNT', 'COUPON EQUIVALENT')

def basis_points(value):
    if value is None or value.strip().lower() in ('', 'n/a', 'na', 'n.a.', 'null'):
        return None
    bp = Decimal(value) * 100
    if not bp.is_finite() or bp != int(bp):
        raise ValueError('Expected an exact published basis-point value')
    return int(bp)

def difference(discount, coupon):
    return None if discount is None or coupon is None else coupon - discount

def load_bills():
    byday = {}
    for year, (digest, count) in PINNED.items():
        source = ROOT / 'data/treasury-bill' / f'bills-{year}.csv'
        if hashlib.sha256(source.read_bytes()).hexdigest() != digest:
            raise ValueError(f'Source vintage differs: {year}')
        expected = ['Date', *(f'{t} WEEKS {q}' for t in TENORS if t != 6 or year >= 2025 for q in QUOTE_TYPES)]
        with source.open(newline='', encoding='utf-8-sig') as f:
            reader = csv.DictReader(f)
            if reader.fieldnames != expected:
                raise ValueError(f'Unexpected Treasury columns: {year}')
            rows = list(reader)
        if len(rows) != count:
            raise ValueError(f'Unexpected date count: {year}')
        for row in rows:
            day = dt.datetime.strptime(row['Date'], '%m/%d/%Y').date().isoformat()
            if int(day[:4]) != year or day in byday:
                raise ValueError(f'Invalid date or duplicate: {day}')
            byday[day] = [basis_points(row.get(f'{t} WEEKS {q}')) for t in TENORS for q in QUOTE_TYPES]
    return [[day, *byday[day]] for day in sorted(byday)]

def outputs():
    rows = load_bills()
    counts = [sum(r[1+i*2] is not None and r[2+i*2] is not None for r in rows) for i in range(len(TENORS))]
    if len(rows) != 1248 or rows[0][0] != '2022-01-03' or rows[-1][0] != '2026-12-31' or counts != [1248, 468, 1248, 1248, 1049, 1248, 1248]:
        raise ValueError('Pinned observation coverage changed; review before release')
    f = io.StringIO(newline='')
    w = csv.writer(f, lineterminator='\n')
    w.writerow(['date', 'maturity_weeks', 'bank_discount_bp', 'coupon_equivalent_bp', 'coupon_minus_discount_bp'])
    for day, *rates in rows:
        for i, weeks in enumerate(TENORS):
            d, c = rates[2*i:2*i+2]
            w.writerow([day, weeks, d, c, difference(d, c)])
    return {
        'treasury-bill-quotes.csv': f.getvalue(),
        'treasury-bill-data.mjs': '// Generated from pinned U.S. Treasury bill CSVs. Integer bp; null means unreported; no fill.\nexport const rows='+json.dumps(rows, separators=(',', ':'))+';\n'
    }

if __name__ == '__main__':
    for name, value in outputs().items():
        p = ASSETS / name
        if '--check' in sys.argv:
            assert p.read_text() == value, p
        else:
            p.write_text(value)
