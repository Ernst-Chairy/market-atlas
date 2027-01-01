"""Pinned EIA US crude supply and refinery utilization — actual weekly aggregates."""
import argparse,csv,hashlib,json,re,datetime,io
from decimal import Decimal
from pathlib import Path
from build_eia_crude import HistoryRows, DATE_LIST, FIRST, LAST
ROOT=Path(__file__).resolve().parents[1]
DATA=ROOT/'data/eia-supply-20261230/weekly-source.csv'
ASSETS=ROOT/'docs/assets'
SERIES={
'WCRFPUS2':('production_kbd','98022ebee292ca4d0a283b0a8ba34bbac8ae1fbf897a0cdfe37fe83a459b56fa','63a3d0e840bb0d660fee00840031ed289b65891d2cd148e9be00e6eb88f94ada',1),
'WCRNTUS2':('net_imports_kbd','66fee87dc8c46a3c6fe5de6718449f74ee57424baa3ad2ed329f7948293265b8','d6b998a11c2b82c53c241d0c04216363857a95252fb6af1fd4618705416f3fbf',1),
'WCRRIUS2':('refiner_crude_input_kbd','3c403517e65047f221975794e8167fda3976a2942bd5f5af90c88f04e7c70b62','7def9db72d1afa5486792a90eb75606ed13c68c36334bf0d679e6b5e9a19d73c',1),
'WPULEUS3':('utilization_tenth_pct','bb584dc1e5331261897245feedb2b65119f54e7dbf6c3c7c10963591205ce1f6','2188d3da5515c3be34f4c463ae16d7b3d17da15a310d4f74f37e4bf671b96a69',10)}
HEADER=['week_end',*[s[0] for s in SERIES.values()]]
SOURCE_SHA='f838e589ed55989c2469175d1a939d53f4d7809b80293d56d0ae7bdffe4b10ef'
def exact(v,scale):
    n=Decimal(str(v).replace(',',''))*scale;assert n==n.to_integral_value()
    return int(n)
def extract(directory):
    import xlrd
    collected=[]
    for code,(_,html_sha,xls_sha,scale) in SERIES.items():
        raw=(directory/(code+'.html')).read_bytes()
        assert hashlib.sha256(raw).hexdigest()==html_sha
        assert b'Release Date: 12/30/2026' in raw
        p=HistoryRows();p.feed(raw.decode('ascii'));rows={}
        for cells in p.rows:
            if len(cells)!=11 or not re.fullmatch(r'20(?:2[2-6])-[A-Z][a-z]{2}',cells[0]):continue
            for date,v in zip(cells[1::2],cells[2::2]):
                if not date:assert not v;continue
                key=datetime.datetime.strptime(cells[0][:4]+'/'+date,'%Y/%m/%d').date().isoformat()
                assert key not in rows and v;rows[key]=exact(v,scale)
        raw=(directory/(code+'.xls')).read_bytes()
        assert hashlib.sha256(raw).hexdigest()==xls_sha
        w=xlrd.open_workbook(file_contents=raw)
        assert any('12/30/2026' in str(cell.value) for row in w.sheet_by_name('Contents').get_rows() for cell in row)
        s=w.sheet_by_name('Data 1');assert s.row_values(1)==['Sourcekey',code]
        xls={}
        for i in range(3,s.nrows):
            date=xlrd.xldate.xldate_as_datetime(s.cell_value(i,0),w.datemode).date().isoformat()
            if not FIRST<=date<=LAST:continue
            v=s.cell_value(i,1);assert isinstance(v,(int,float)) and date not in xls
            xls[date]=exact(v,scale)
        assert sorted(rows)==DATE_LIST and rows==xls,(code,len(rows),len(xls))
        collected.append(rows)
    return csvstr(HEADER,[[d,*[v[d] for v in collected]] for d in DATE_LIST])
def csvstr(header,rows):
    b=io.StringIO(newline='');w=csv.writer(b,lineterminator='\n');w.writerow(header);w.writerows(rows);return b.getvalue()
def load():
    assert hashlib.sha256(DATA.read_bytes()).hexdigest()==SOURCE_SHA
    with DATA.open() as f:
        r=csv.reader(f);assert next(r)==HEADER;raw=[[line[0],*[int(x) for x in line[1:]]] for line in r]
    assert [r[0] for r in raw]==DATE_LIST and all(r[1]>0 and r[3]>0 and 0<=r[4]<=1000 for r in raw)
    assert raw[-1]==['2026-12-25',14156,2157,17258,973]
    return raw
def outputs():
    raw=load()
    with (ASSETS/'eia-crude-weekly.csv').open() as f:stock={r['week_end']:r for r in csv.DictReader(f)}
    assert sorted(stock)==DATE_LIST
    out=[]
    for i,r in enumerate(raw):
        date,production,net,input_,util=r;s=stock[date]
        # Partial flow gap is explicitly not the published adjustment or a complete balance.
        gap=production+net-input_
        stock_change=int(s['weekly_total_change_thousand_barrels']) if s['weekly_total_change_thousand_barrels'] else None
        avgs=[sum(Decimal(q[k]) for q in raw[i-3:i+1])/4 for k in (1,2,3,4)] if i>=3 else [None]*4
        out.append([*r,gap,stock_change,*avgs])
    csvtext=csvstr(HEADER+['partial_gap_kbd','total_stock_change_kb','avg4_production_kbd','avg4_net_imports_kbd','avg4_refiner_input_kbd','avg4_utilization_tenth_pct'],out)
    mjs='// EIA official public weekly data (2026-12-30 vintage), original values and exact four-week averages.\nexport const supplyRows='+json.dumps(out,default=lambda x:float(x),separators=(',',':'))+';\n'
    return {'eia-supply-weekly.csv':csvtext,'eia-supply-data.mjs':mjs}
def build(check=False):
    for n,v in outputs().items():
        p=ASSETS/n
        if check:assert p.read_text()==v
        else:p.write_text(v)
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--check',action='store_true');p.add_argument('--official-dir',type=Path);a=p.parse_args()
    if a.official_dir:assert DATA.read_text()==extract(a.official_dir)
    build(a.check)
