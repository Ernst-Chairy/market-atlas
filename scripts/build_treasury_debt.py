"""Reproduce the frozen Treasury Debt to the Penny snapshot in exact cents."""
import argparse,csv,hashlib,io,json
from decimal import Decimal
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
DATA=ROOT/'data/treasury-debt-20270102/daily-source.csv'
ASSETS=ROOT/'docs/assets'
FIELDS=['record_date','debt_held_public_amt','intragov_hold_amt','tot_pub_debt_out_amt']
RAW_SHA={'json':'5265b0b4ec41f3a7f98f4873821b98087fc02171e52928faf2f4fab8243321dd','csv':'eddb7dd330cac731d8dd52c3804a5613a05d075d1cedc181214b2e8b6f96cbba'}
def csv_text(fields,rows):
    b=io.StringIO(newline='');w=csv.writer(b,lineterminator='\n');w.writerow(fields);w.writerows(rows);return b.getvalue()
def validate(rows):
    assert len(rows)==1251 and rows[0][0]=='2022-01-03' and rows[-1][0]=='2026-12-30'
    assert [r[0] for r in rows]==sorted(set(r[0] for r in rows))
    for d,p,g,t in rows:
        assert all(Decimal(v)>0 and Decimal(v)*100==(Decimal(v)*100).to_integral_value() for v in (p,g,t))
        assert Decimal(p)+Decimal(g)==Decimal(t),d
    return rows
def extract(directory):
    raw={x:(directory/('debt.'+x)).read_bytes() for x in RAW_SHA}
    assert all(hashlib.sha256(v).hexdigest()==RAW_SHA[k] for k,v in raw.items())
    obj=json.loads(raw['json']);assert obj['meta']['total-count']==1251 and obj['meta']['total-pages']==1
    c=list(csv.DictReader(io.StringIO(raw['csv'].decode())))
    assert c==obj['data']
    return csv_text(FIELDS,validate([[r[k] for k in FIELDS] for r in c]))
def load():
    assert hashlib.sha256(DATA.read_bytes()).hexdigest()=="ec2bac28ea1ef5e8e25a490216b88bd2f78ba9c7ec5cbc3a742a3334a568eb7c"
    with DATA.open() as f:
        r=csv.reader(f);assert next(r)==FIELDS;return validate(list(r))
def outputs():
    rows=load();months={r[0][:7]:r for r in rows};assert len(months)==60
    return {'treasury-debt-daily.csv':csv_text(FIELDS,rows),'treasury-debt-data.mjs':'// Official Treasury Debt to the Penny, last published observation in each calendar month. Exact USD strings.\nexport const debtRows='+json.dumps(list(months.values()),separators=(',',':'))+';\n'}
def build(check):
    for name,value in outputs().items():
        p=ASSETS/name
        if check:assert p.read_text()==value,name
        else:p.write_text(value)
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--check',action='store_true');p.add_argument('--official-dir',type=Path);a=p.parse_args()
    if a.official_dir:
        x=extract(a.official_dir)
        if DATA.exists():assert DATA.read_text()==x
        else:DATA.write_text(x)
    build(a.check)
