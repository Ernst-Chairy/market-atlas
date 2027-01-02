"""Frozen Census/BEA monthly nominal goods and services exhibit, no imputation."""
import argparse,calendar,csv,hashlib,io,json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
SRC=ROOT/'data/census-trade-20270102'
ASSETS=ROOT/'docs/assets'
RAW_SHA='f181a5543ad2a448aa4e5d5176d408a02e5e59633151263d965fe136c8f5fde6'
METRICS=['balance_total','balance_goods','balance_services','exports_total','exports_goods','exports_services','imports_total','imports_goods','imports_services']
def csv_text(header,rows):
    s=io.StringIO(newline='');w=csv.writer(s,lineterminator='\n');w.writerow(header);w.writerows(rows);return s.getvalue()
def extract(source):
    import openpyxl
    assert hashlib.sha256(source.read_bytes()).hexdigest()==RAW_SHA
    sheet=openpyxl.load_workbook(source,read_only=True,data_only=True).active
    result=[]; annual=[];year=None;months={n:i for i,n in enumerate(calendar.month_name) if i}
    assert 'Seasonally adjusted' in list(sheet.values)[1][0]
    for r in sheet.values:
        label=r[0]
        if isinstance(label,int) or isinstance(label,str) and label.strip().isdigit():
            year=int(label);continue
        if year is None or not 2021<=year<=2026:continue
        if label in months:result.append([f'{year}-{months[label]:02}',*r[1:10]])
        elif isinstance(label,str) and label.startswith('Jan. -'):
            assert label==('Jan. - Oct.' if year==2026 else 'Jan. - Dec.')
            annual.append([str(year),10 if year==2026 else 12,*r[1:10]])
    validate(result,annual)
    return result,annual
def validate(months,annual):
    assert [r[0] for r in months]==[f'{y}-{m:02}' for y in range(2021,2027) for m in range(1,13)]
    assert [r[:2] for r in annual]==[[str(y),12 if y<2026 else 10] for y in range(2021,2027)]
    assert all(all(isinstance(v,int) for v in r[1:]) for r in months[:-2])
    assert all(all(v is None for v in r[1:]) for r in months[-2:])
    for row in months[:-2]:
        b,g,s,x,xg,xs,m,mg,ms=row[1:]
        assert max(abs(v) for v in (b-g-s,b-x+m,g-xg+mg,s-xs+ms,x-xg-xs,m-mg-ms))<=1
    for row in annual:
        subset=[r[1:] for r in months if r[0].startswith(row[0]) and r[1] is not None]
        assert len(subset)==row[1]
        assert max(abs(v-sum(r[j] for r in subset)) for j,v in enumerate(row[2:]))<=3
    assert months[-3]==['2026-10',-120267,-150253,29986,331355,219319,112036,451622,369573,82050]
def load():
    def read(filename,fields,sha):
        assert hashlib.sha256((SRC/filename).read_bytes()).hexdigest()==sha
        with (SRC/filename).open() as f:
            r=csv.reader(f);assert next(r)==fields
            return [[row[0],*(int(v) if v!='' else None for v in row[1:])] for row in r]
    months=read('monthly-source.csv',['month',*METRICS],'bcd8f92a673005fe4a74277ba017bb1c60026206ddc37a2c6d2c7333ed1a7d40')
    annual=read('annual-source.csv',['year','months',*METRICS],'580e620fe77ac2ef11403b1bca42dc477636be8e3917871562b7615ee0312c70')
    validate(months,annual)
    return months,annual
def outputs():
    monthly,annual=load()
    return {'census-trade-monthly.csv':csv_text(['month',*METRICS],monthly),
        'census-trade-annual.csv':csv_text(['year','months',*METRICS],annual),
        'census-trade-data.mjs':'// Census/BEA Exhibit history, USD millions, seasonally adjusted, Dec 8 2026 release.\nexport const tradeMonths='+json.dumps(monthly,separators=(',',':'))+';\nexport const tradeAnnual='+json.dumps(annual,separators=(',',':'))+';\n'}
def build(check):
    for k,v in outputs().items():
        p=ASSETS/k
        if check:assert p.read_text()==v,k
        else:p.write_text(v)
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--check',action='store_true');p.add_argument('--official-xlsx',type=Path);a=p.parse_args()
    if a.official_xlsx:
        monthly,annual=extract(a.official_xlsx)
        for name,header,rows in [('monthly-source.csv',['month',*METRICS],monthly),('annual-source.csv',['year','months',*METRICS],annual)]:
            dest=SRC/name;value=csv_text(header,rows)
            if dest.exists():assert dest.read_text()==value
            else:dest.write_text(value)
    build(a.check)
