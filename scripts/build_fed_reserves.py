"""Reproduce frozen official H.4.1 Wednesday stock levels, all USD millions."""
import argparse,csv,datetime,hashlib,json,html.parser
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
DATA=ROOT/'data/fed-h41-20261231'
ASSETS=ROOT/'docs/assets'
SERIES=['WTFSRFL','WTFORBAFL','WRBWFRBL','WCICL','WDTGAL','WLRRAL']
HASH={
'WTFSRFL':'60c1804ae204dc5e450b3e53444fd40af41505425ca4415b6363385c646bc1b7',
'WTFORBAFL':'af280539b32a8b7efb7b097ad5a6770518a1b54548611bb4ea167140a2e7e7cd',
'WRBWFRBL':'3663c1653e8bfe3d7cb46cff33fd2d203194977caa68842c80529797bb89a564',
'WCICL':'d985878db919a92cf1930c84cf6faa3fb34dcff8f79191e0b1c34bfc45cb1395',
'WDTGAL':'004216781aa89b1c596c9fad0eb9b77760a426802a22130ea0043624c5658f6b',
'WLRRAL':'d36b879dc060764e4bfc44662d0406fedcf0d1f70cfca4eb4c6b073da62eb706'}
LATEST=['2026-12-30',6802506,3848137,2954369,2539907,925189,312000]
def load():
    source=[]
    for name in SERIES:
        p=DATA/(name+'.csv')
        assert hashlib.sha256(p.read_bytes()).hexdigest()==HASH[name]
        with p.open() as file:
            reader=csv.DictReader(file)
            assert reader.fieldnames==['observation_date',name]
            raw=list(reader)
        assert len(raw)==261 and all(x[name] for x in raw)
        values={x['observation_date']:int(x[name]) for x in raw}
        assert len(values)==len(raw)
        source.append(values)
    dates=[(datetime.date(2022,1,5)+datetime.timedelta(weeks=i)).isoformat() for i in range(261)]
    assert all(list(x)==dates for x in source)
    rows=[[d,*[values[d] for values in source]] for d in dates]
    assert rows[-1]==LATEST
    assert all(abs(r[1]-r[2]-r[3])<=1 for r in rows)
    return rows
def outputs():
    rows=load()
    mjs='// Fed H.4.1 Table 1, Wednesday levels 2026-12-31 vintage via FRED. USD millions.\nexport const weeklyReserves='+json.dumps(rows,separators=(',',':'))+';\n'
    csvtext='date,supply_usd_million,absorb_usd_million,reserves_usd_million,currency_usd_million,tga_usd_million,total_reverse_repo_usd_million,derived_other_absorbing_usd_million,published_rounding_residual_usd_million\n'
    for r in rows:csvtext+=','.join(map(str,[*r,r[2]-sum(r[4:]),r[1]-r[2]-r[3]]))+'\n'
    return {'fed-reserves-data.mjs':mjs,'fed-reserves-weekly.csv':csvtext}
class ReleaseTables(html.parser.HTMLParser):
    def __init__(self):
        super().__init__();self.depth=0;self.tables=[];self.row=None;self.cell=None
    def handle_starttag(self,tag,attrs):
        if tag=='table':
            self.depth+=1
            if self.depth==1:self.tables.append([])
        if self.depth!=1:return
        if tag=='tr':self.row=[]
        if tag in ('th','td'):self.cell=''
    def handle_data(self,data):
        if self.depth==1 and self.cell is not None:self.cell+=data
    def handle_endtag(self,tag):
        if self.depth==1:
            if tag in ('th','td') and self.cell is not None:
                if self.row is not None:self.row.append(' '.join(self.cell.split()))
                self.cell=None
            if tag=='tr' and self.row is not None:self.tables[-1].append(self.row);self.row=None
        if tag=='table':self.depth-=1
def verify_release(path):
    raw=path.read_bytes()
    assert hashlib.sha256(raw).hexdigest()=='154fa03f26b78978b79ec020e7940d31b08290308ac654775eec1fed4e5ad79f'
    assert b'December 31, 2026' in raw
    parser=ReleaseTables();parser.feed(raw.decode('utf-8'))
    # Table 1 is published in two halves, following the contents table.
    tables=parser.tables[1:3]
    assert all(any('Wednesday' in cell and 'Dec 30, 2026' in cell for row in table for cell in row) for table in tables)
    labels=['Total factors supplying reserve funds','Total factors, other than reserve balances, absorbing reserve funds','Reserve balances with Federal Reserve Banks','Currency in circulation','U.S. Treasury, General Account','Reverse repurchase agreements']
    observed=[]
    for label in labels:
        matches=[row for table in tables for row in table if len(row)==5 and row[0].startswith(label)]
        assert len(matches)==1,(label,matches)
        observed.append(int(matches[0][-1].replace(',','')))
    assert observed==LATEST[1:]
    return observed
def build(check=False):
    for name,value in outputs().items():
        p=ASSETS/name
        if check:assert p.read_text()==value,p
        else:p.write_text(value)
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--check',action='store_true');p.add_argument('--official-html',type=Path);a=p.parse_args();build(a.check)
    if a.official_html:verify_release(a.official_html)
