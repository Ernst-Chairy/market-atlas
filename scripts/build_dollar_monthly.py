"""Pinned Federal Reserve H.10 monthly nominal/real dollar index snapshot."""
import argparse,csv,datetime as dt,hashlib,html.parser,io,json
from decimal import Decimal
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
SOURCE=ROOT/'data/fed-h10-monthly-20261208/six-monthly-indices.csv'
ASSETS=ROOT/'docs/assets'
CSV_SHA='27548f3ecd23288d4e7c248b81d9138b3407d63553ae014cdeef73006e54a844'
VINTAGE='2026-12-08'
# Keys, exact official table titles and original HTML hashes.
SERIES=[
('broad_nominal','jrxwtfb_nm','Nominal Broad Dollar Index - Monthly Index','d6502611333451966eb5410cdfb8f48014f98a1862280978a03785ef24fc4be1'),
('afe_nominal','jrxwtfn_nm','Nominal Advanced Foreign Economies Dollar Index - Monthly Index','57185e0e4ff5a64597f9e6b4de719b54a25d05db4db43d4ae8bcf96e11fc8cfc'),
('eme_nominal','jrxwtfo_nm','Nominal Emerging Market Economies Dollar Index - Monthly Index','73f5617b3f3a50765a1a63c56194d3ebba5bf71d2bc5309d3cb521ee7df28b6e'),
('broad_real','jrxwtfbc_nm','Real Broad Dollar Index -- Monthly Index','38edc2b436b71ee2ddb8ce1da317e158ce40c60fb0a82a7161b6b02822d8c81e'),
('afe_real','jrxwtfnc_nm','Real Advanced Foreign Economies Dollar Index -- Monthly Index','6066896e4e766e1dd4fa36b32ecaac39b558f237e46d69783aa5c8b4f017e853'),
('eme_real','jrxwtfoc_nm','Real Emerging Market Economies Dollar Index -- Monthly Index','afd402206cdc6d4ba51b75ecbb6e5bc6b3690754ad4e4969b9bdf19a5bf098cb')
]
# Explicit, continuous dates; no interpolation, no calendar placeholder.
MONTHS=[f'{y}-{m:02d}' for y in range(2006,2027) for m in range(1,13) if (y,m)<=(2026,11)]
KEYS=[s[0] for s in SERIES]
class Table(html.parser.HTMLParser):
    def __init__(self,title):
        super().__init__();self.title=title;self.active=False;self.rows=[];self.row=None;self.cell=None
    def handle_starttag(self,tag,attrs):
        if tag=='table' and dict(attrs).get('title','').strip()==self.title:self.active=True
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
def parse(path,title,sha):
    raw=path.read_bytes()
    assert hashlib.sha256(raw).hexdigest()==sha,path
    assert b'Release Date: Tuesday, December 08, 2026' in raw
    p=Table(title);p.feed(raw.decode('utf-8'))
    rows=[]
    for r in p.rows:
        if r==['Date','Rate']:continue
        assert len(r)==2,r
        m=dt.datetime.strptime(r[0],'%b %Y').strftime('%Y-%m')
        assert Decimal(r[1])>0 and Decimal(r[1]).as_tuple().exponent==-4
        rows.append((m,r[1]))
    assert [r[0] for r in rows]==MONTHS
    return dict(rows)
def extract(source_dir):
    raw=[parse(source_dir/(s[1]+'.html'),s[2],s[3]) for s in SERIES]
    buf=io.StringIO(newline='');w=csv.writer(buf,lineterminator='\r\n')
    w.writerow(['month',*KEYS]);w.writerows([[m,*[v[m] for v in raw]] for m in MONTHS])
    return buf.getvalue().encode('utf-8')
def load():
    raw=SOURCE.read_bytes()
    assert hashlib.sha256(raw).hexdigest()==CSV_SHA
    data=list(csv.DictReader(io.StringIO(raw.decode('utf-8'))))
    assert [r['month'] for r in data]==MONTHS and len(data)==251
    rows=[]
    for r in data:
        assert list(r)==['month',*KEYS]
        vs=[Decimal(r[k]) for k in KEYS]
        assert all(v>0 and v.as_tuple().exponent==-4 for v in vs)
        rows.append([r['month'],*[int(v*10000) for v in vs]])
    assert rows[0]==['2006-01',*[1000000]*6]
    assert rows[-1]==['2026-11',1227964,1158704,1315982,1174787,1291138,1069136]
    return rows
def outputs():
    rows=load()
    data=('// Federal Reserve H.10 monthly indices, 2026-12-08 vintage. Exact index levels multiplied by 10000.\n'
          'export const months='+json.dumps(rows,separators=(',',':'))+';\n')
    return {'fed-h10-monthly-indices.csv':SOURCE.read_bytes(),'dollar-monthly-data.mjs':data.encode()}
def build(check=False,source_dir=None):
    if source_dir is not None:assert extract(source_dir)==SOURCE.read_bytes(),'Anchor CSV differs from six official HTML tables'
    for name,value in outputs().items():
        p=ASSETS/name
        if check:assert p.read_bytes()==value,p
        else:p.write_bytes(value)
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--check',action='store_true');p.add_argument('--source-dir',type=Path);args=p.parse_args()
    build(args.check,args.source_dir)
