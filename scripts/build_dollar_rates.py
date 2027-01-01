"""Pinned Federal Reserve H.10 observations joined with existing Treasury data."""
import argparse,csv,datetime,hashlib,html.parser,json
from decimal import Decimal
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
DATA=ROOT/'data/fed-h10-20261228/broad-dollar-daily.csv'
ASSETS=ROOT/'docs/assets'
HTML_SHA='ee72c5b70bbd23cbf55d102ac735285ddec4232157508854ce599127917e17fe'
TREASURY_SHA='9db5ddb5a08322c9cd17e85b71f917b844301284ce8f83e4a667b27591be57d5'
class Table(html.parser.HTMLParser):
    def __init__(self):super().__init__();self.active=False;self.rows=[];self.row=None;self.cell=None
    def handle_starttag(self,tag,attrs):
        if tag=='table' and dict(attrs).get('title','').strip()=='Nominal Broad Dollar Index - Daily Index':self.active=True
        if not self.active:return
        if tag=='tr':self.row=[]
        elif tag in ('th','td'):self.cell=''
    def handle_data(self,data):
        if self.active and self.cell is not None:self.cell+=data
    def handle_endtag(self,tag):
        if not self.active:return
        if tag in ('th','td') and self.cell is not None:
            if self.row is not None:self.row.append(' '.join(self.cell.split()))
            self.cell=None
        elif tag=='tr' and self.row is not None:self.rows.append(self.row);self.row=None
        elif tag=='table':self.active=False
def extract(path):
    raw=path.read_bytes()
    assert hashlib.sha256(raw).hexdigest()==HTML_SHA
    assert b'December 28, 2026' in raw
    p=Table();p.feed(raw.decode('utf-8'));rows=[]
    for row in p.rows:
        assert len(row)==2,row
        d=datetime.datetime.strptime(row[0],'%d-%b-%y').date().isoformat()
        if d<'2022-01-01':continue
        v=row[1]
        if v!='ND':assert Decimal(v)>0 and Decimal(v).as_tuple().exponent==-4
        rows.append((d,'' if v=='ND' else v))
    return 'date,broad_dollar_index\n'+''.join(f'{d},{v}\n' for d,v in rows)
def load():
    treasury=ASSETS/'treasury-daily.csv'
    assert hashlib.sha256(treasury.read_bytes()).hexdigest()==TREASURY_SHA
    assert hashlib.sha256(DATA.read_bytes()).hexdigest()==SOURCE_SHA
    with DATA.open() as stream:f=list(csv.DictReader(stream))
    assert len(f)==1300 and sum(not r['broad_dollar_index'] for r in f)==54
    ids=[r['date'] for r in f];assert ids==sorted(set(ids)) and ids[0]=='2022-01-03' and ids[-1]=='2026-12-25'
    fed={r['date']:int(Decimal(r['broad_dollar_index'])*10000) for r in f if r['broad_dollar_index']}
    with treasury.open() as stream:t=list(csv.DictReader(stream))
    assert len(t)==1248
    rows=[[r['date'],fed[r['date']],int(r['24m_bp']),int(r['120m_bp'])] for r in t if r['date'] in fed and r['24m_bp'] and r['120m_bp']]
    assert len(rows)==1243 and rows[0]==['2022-01-03',1154101,78,163] and rows[-1]==['2026-12-24',1253748,485,504]
    return rows
def outputs():
    rows=load()
    mjs='// Board H.10 2026-12-28 and Treasury CMT. Index units x10000; yields in bp.\nexport const pairedLevels='+json.dumps(rows,separators=(',',':'))+';\n'
    content='previous_date,date,calendar_days,previous_dollar_index,dollar_index,dollar_change_percent,previous_2y_bp,2y_bp,2y_change_bp,previous_10y_bp,10y_bp,10y_change_bp\n'
    for a,b in zip(rows,rows[1:]):
        gap=(datetime.date.fromisoformat(b[0])-datetime.date.fromisoformat(a[0])).days
        p=(Decimal(b[1])/Decimal(a[1])-1)*100
        content+=f'{a[0]},{b[0]},{gap},{Decimal(a[1])/10000:.4f},{Decimal(b[1])/10000:.4f},{p:.10f},{a[2]},{b[2]},{b[2]-a[2]},{a[3]},{b[3]},{b[3]-a[3]}\n'
    return {'dollar-rates-data.mjs':mjs,'dollar-rates-paired.csv':content}
def build(check):
    for name,value in outputs().items():
        p=ASSETS/name
        if check:assert p.read_text()==value,p
        else:p.write_text(value)
SOURCE_SHA='e1d2025fe92bd5c232355312b2c802097508fde892b8c43b24172be12c090b92'
if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--check',action='store_true');parser.add_argument('--source-html',type=Path);args=parser.parse_args()
    if args.source_html:
        content=extract(args.source_html)
        if args.check:assert DATA.read_text()==content
        else:DATA.write_text(content)
    build(args.check)
