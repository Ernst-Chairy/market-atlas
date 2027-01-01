"""Reproduce the pinned real-yield data and exact date/tenor join; no network."""
from pathlib import Path
import csv, datetime as dt, hashlib, json, sys
from decimal import Decimal
ROOT=Path(__file__).resolve().parents[1]
ASSETS=ROOT/'docs/assets'
TENORS=(5,7,10,20,30)
PINNED={
2022:('70b21a92a05801c479f1ddaee21137b7f842d43d883d32d57f9bbae272111a48',249),
2023:('ef28bcafaca75c45bb6b3491b4df4bd1b5e2ab7ff35ac014b6f8362df330c0ca',250),
2024:('d3ff00a9287ebf68fdc80e72fb2d1895a73c84b3ff2a6ca8c6d64648cb470f16',250),
2025:('d3d3131c41e1f93f4661d227ce7079049d51888b395aaff863b6ad8e08838b64',249),
2026:('4970867c5ea3545c9a8336d9a6ca39485eca4d7d0a16f20703ae8f707a576541',250)}
def basis_points(value):
    if value.strip().lower() in ('','n/a','na','n.a.','n/a.','null'):return None
    bp=Decimal(value)*100
    if not bp.is_finite() or bp!=int(bp):raise ValueError('Not an exact basis-point observation')
    return int(bp)
def load_real():
    byday={}
    for year,(digest,count) in PINNED.items():
        p=ROOT/'data/treasury-real'/f'tips-real-{year}.csv'
        if hashlib.sha256(p.read_bytes()).hexdigest()!=digest:raise ValueError('Source vintage differs')
        with p.open(newline='',encoding='utf-8-sig') as f:
            r=csv.DictReader(f);assert r.fieldnames==['Date',*(f'{t} YR' for t in TENORS)]
            rows=list(r)
        if len(rows)!=count:raise ValueError('Unexpected number of published observations')
        for r in rows:
            day=dt.datetime.strptime(r['Date'],'%m/%d/%Y').date()
            if day.year!=year or day.isoformat() in byday:raise ValueError('Invalid date or duplicate')
            byday[day.isoformat()]=[basis_points(r[f'{t} YR']) for t in TENORS]
    return byday
def join(nominal,real):
    output=[]
    for day in sorted(nominal.keys() | real.keys()):
        n=nominal.get(day,[None]*5);r=real.get(day,[None]*5)
        output.append([day,*n,*r,*[a-b if a is not None and b is not None else None for a,b in zip(n,r)]])
    return output
def outputs():
    with (ASSETS/'treasury-daily.csv').open(newline='') as f:
        nominal={r['date']:[int(r[f'{12*t}m_bp']) if r[f'{12*t}m_bp'] else None for t in TENORS] for r in csv.DictReader(f)}
    real=load_real()
    if len(nominal)!=1248 or len(real)!=1248 or nominal.keys()!=real.keys():raise ValueError('Historical date coverage changed; review before release')
    rows=join(nominal,real)
    import io
    f=io.StringIO(newline='');w=csv.writer(f,lineterminator='\n')
    w.writerow(['date',*(f'{t}y_{series}_bp' for series in ('nominal','real','breakeven_proxy') for t in TENORS)]);w.writerows(rows)
    return {'treasury-real-comparison.csv':f.getvalue(),'treasury-real-data.mjs':'// Generated from pinned U.S. Treasury CSVs. Integer bp; null means unreported.\nexport const rows='+json.dumps(rows,separators=(',',':'))+';\n'}
if __name__=='__main__':
    for name,value in outputs().items():
        p=ASSETS/name
        if '--check' in sys.argv:assert p.read_text()==value,p
        else:p.write_text(value)
