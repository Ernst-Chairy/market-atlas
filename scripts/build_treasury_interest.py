"""Frozen U.S. Treasury interest-expense leaves, exact signed-cent aggregations."""
import argparse,csv,hashlib,io,json,re,calendar
from collections import defaultdict
from decimal import Decimal
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
SOURCE=ROOT/'data/treasury-interest-20270102/leaf-source.csv'
ASSETS=ROOT/'docs/assets'
RAW_SHA='739df5a7f6abb93ee31ae24898c8e9b78c8790d4a38ca4028c8877456e4fc7ff'
FIELDS=['record_date','record_fiscal_year','src_line_nbr','expense_catg_desc','expense_group_desc','expense_type_desc','month_expense_amt','fytd_expense_amt']
PUBLIC='INTEREST EXPENSE ON PUBLIC ISSUES'
GAS='INTEREST EXPENSE ON GOVT ACCOUNT SERIES'
MONTH_FIELDS=['record_date','fiscal_year','public_month_usd','gas_month_usd','total_month_usd','public_fytd_usd','gas_fytd_usd','total_fytd_usd']
def csv_text(fields,rows):
    out=io.StringIO(newline='');w=csv.writer(out,lineterminator='\n');w.writerow(fields);w.writerows(rows);return out.getvalue()
def months():
    return [f'{y}-{m:02}-{calendar.monthrange(y,m)[1]:02}' for y in range(2021,2027) for m in range(1,13) if (y,m)<=(2026,11)]
def extract(raw_path):
    raw=raw_path.read_bytes();assert hashlib.sha256(raw).hexdigest()==RAW_SHA
    j=json.loads(raw);assert j['meta']['total-count']==2698 and j['meta']['total-pages']==1
    rows=[[r[k] for k in FIELDS] for r in j['data']]
    aggregate(rows);return csv_text(FIELDS,rows)
def amount(v):
    assert re.fullmatch(r'-?\d+\.\d{2}',v),v
    return Decimal(v)
def aggregate(rows):
    dates=defaultdict(list)
    for row in rows:
        date,fy,line,cat,group,typ,m,y=row
        assert date in months() and int(fy)==int(date[:4])+(int(date[5:7])>=10)
        assert cat in (PUBLIC,GAS) and group and typ;amount(m);amount(y)
        dates[date].append(row)
    assert len(rows)==2698 and list(dates)==months()
    keys=None;prior={};previous_cat={};leaf_residual=[];group_residual=[]
    result=[]
    for date,ds in dates.items():
        keyset={(r[3],r[4],r[5]) for r in ds}
        assert len(ds)==len(keyset)==38 and [int(r[2]) for r in ds]==list(range(1,39))
        if keys is None:keys=keyset
        assert keyset==keys
        assert sum(r[3]==PUBLIC for r in ds)==29 and sum(r[3]==GAS for r in ds)==9
        cats=defaultdict(lambda:[Decimal(0),Decimal(0)])
        groups=defaultdict(lambda:[Decimal(0),Decimal(0)])
        for _,fy,_,cat,group,typ,m,y in ds:
            k=(cat,group,typ);m,y=amount(m),amount(y)
            cats[cat][0]+=m;cats[cat][1]+=y;groups[k[:2]][0]+=m;groups[k[:2]][1]+=y
            if date[5:7]=='10':res=y-m
            elif k in prior:res=y-prior[k]-m
            else:res=Decimal(0)
            if res:leaf_residual.append((date,k,res))
            prior[k]=y
        for k,(m,y) in {**cats,**groups}.items():
            if date[5:7]=='10':res=y-m
            elif k in previous_cat:res=y-previous_cat[k]-m
            else:res=Decimal(0)
            if isinstance(k,str):assert res==0,(date,k,res)
            elif res:group_residual.append((date,k,res))
            previous_cat[k]=y
        p,g=cats[PUBLIC],cats[GAS]
        result.append([date,ds[0][1],str(p[0]),str(g[0]),str(p[0]+g[0]),str(p[1]),str(g[1]),str(p[1]+g[1])])
    assert len(leaf_residual)==10 and max(abs(x[2]) for x in leaf_residual)==Decimal('6199829.47')
    assert len(group_residual)==6 and max(abs(x[2]) for x in group_residual)==Decimal('2.64')
    return result,leaf_residual,group_residual
def load():
    with SOURCE.open() as f:
        r=csv.reader(f);assert next(r)==FIELDS;rows=list(r)
    assert hashlib.sha256(SOURCE.read_bytes()).hexdigest()==SOURCE_SHA
    return rows
def outputs():
    rows=load();monthly,_,_=aggregate(rows)
    return {'treasury-interest-leaf.csv':csv_text(FIELDS,rows),'treasury-interest-monthly.csv':csv_text(MONTH_FIELDS,monthly),
        'treasury-interest-data.mjs':'// U.S. Treasury interest expense, month and fiscal-year-to-date signed dollar strings. 2021 is a comparison anchor.\nexport const interestRows='+json.dumps(monthly,separators=(',',':'))+';\n'}
def build(check):
    for k,v in outputs().items():
        p=ASSETS/k
        if check:assert p.read_text()==v,k
        else:p.write_text(v)
SOURCE_SHA='29f15dc48ee752b4834a4df7ef4ef99169a4bdba2ae0aef9c00964512f89894c'
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--check',action='store_true');p.add_argument('--official-json',type=Path);a=p.parse_args()
    if a.official_json:
        v=extract(a.official_json)
        if SOURCE.exists():assert SOURCE.read_text()==v
        else:SOURCE.write_text(v)
    build(a.check)
