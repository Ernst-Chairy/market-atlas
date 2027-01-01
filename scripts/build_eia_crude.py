"""Pinned EIA weekly oil stock study; native original units thousand barrels."""
import argparse,csv,datetime,hashlib,html.parser,json,re
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
DATA=ROOT/'data/eia-crude-20261230/weekly-source.csv'
ASSETS=ROOT/'docs/assets'
SERIES=['WCRSTUS1','WCESTUS1','WCSSTUS1']
HTML_SHA={'WCRSTUS1':'8bd97d9d94cd56c6935eaf5fe405aeeefb6401fb366678b163d745295107f202','WCESTUS1':'0cf916fc92de8259171c454f5c465e1122d00c8fa6278ec257477ba104155da6','WCSSTUS1':'4e64e375cc4183423a2f600f3e5d73a8c2e84d7372e61661860d96a70c82622d'}
XLS_SHA={'WCRSTUS1':'428d8727d395fe9089fcecf72faf07544fc80c911af6da6be1437b37d9750ba0','WCESTUS1':'a5ce3a5a694a11783df14e0cdd943469016e2f55d074a6a972a24bbb1521de35','WCSSTUS1':'0fc11f8e9da8c6be4824551331458a44170f3230898aa425ecdad943757dd1e9'}
SOURCE_SHA='c74c7390cf6a2a51f6780a30dd1e318372aa259355e013ed543a5a1adafa9884'
FIRST='2022-01-07';LAST='2026-12-25'
DATE_LIST=[(datetime.date.fromisoformat(FIRST)+datetime.timedelta(weeks=i)).isoformat() for i in range(260)]
HEADER='week_end,total_thousand_barrels,commercial_thousand_barrels,spr_thousand_barrels'
class HistoryRows(html.parser.HTMLParser):
    def __init__(self):
        super().__init__();self.stack=[];self.rows=[]
    def handle_starttag(self,tag,attrs):
        if tag=='tr':self.stack.append([[],None])
        elif tag in ('th','td') and self.stack:self.stack[-1][1]=''
    def handle_data(self,data):
        if self.stack and self.stack[-1][1] is not None:self.stack[-1][1]+=data
    def handle_endtag(self,tag):
        if tag in ('th','td') and self.stack and self.stack[-1][1] is not None:
            cells,current=self.stack[-1];cells.append(' '.join(current.split()));self.stack[-1][1]=None
        if tag=='tr' and self.stack:
            self.rows.append(self.stack.pop()[0])
def html_values(path,series):
    raw=path.read_bytes();assert hashlib.sha256(raw).hexdigest()==HTML_SHA[series]
    assert b'Release Date: 12/30/2026' in raw
    parser=HistoryRows();parser.feed(raw.decode('ascii'));out={}
    for cells in parser.rows:
        if len(cells)!=11 or not re.fullmatch(r'20(?:2[2-6])-[A-Z][a-z]{2}',cells[0]):continue
        year=cells[0][:4]
        for date,value in zip(cells[1::2],cells[2::2]):
            if not date:assert not value;continue
            d=datetime.datetime.strptime(year+'/'+date,'%Y/%m/%d').date().isoformat()
            assert value and d not in out
            out[d]=int(value.replace(',',''))
    assert sorted(out)==DATE_LIST,(series,len(out))
    return out
def workbook_values(path,series):
    # Optional confirmation against the original .xls; normal CI verifies the
    # pinned source CSV with Python standard library only. xlrd is used solely
    # when the exact original workbooks are supplied.
    import xlrd
    raw=path.read_bytes();assert hashlib.sha256(raw).hexdigest()==XLS_SHA[series]
    b=xlrd.open_workbook(file_contents=raw)
    assert any('12/30/2026' in str(v) for row in b.sheet_by_name('Contents').get_rows() for v in [c.value for c in row])
    s=b.sheet_by_name('Data 1');assert s.row_values(1)==['Sourcekey',series]
    result={}
    for i in range(3,s.nrows):
        date=xlrd.xldate.xldate_as_datetime(s.cell_value(i,0),b.datemode).date().isoformat()
        if not FIRST<=date<=LAST:continue
        val=s.cell_value(i,1);assert isinstance(val,(int,float)) and val==int(val) and date not in result
        result[date]=int(val)
    assert sorted(result)==DATE_LIST
    return result
def extract(directory):
    vals=[]
    for series in SERIES:
        h=html_values(directory/(series+'.html'),series)
        w=workbook_values(directory/(series+'.xls'),series)
        assert h==w,series;vals.append(h)
    return HEADER+'\n'+''.join(','.join(map(str,[d,*[v[d] for v in vals]]))+'\n' for d in DATE_LIST)
def load():
    assert hashlib.sha256(DATA.read_bytes()).hexdigest()==SOURCE_SHA
    with DATA.open() as f:
        reader=csv.reader(f);assert next(reader)==HEADER.split(',');rows=[[r[0],*[int(x) for x in r[1:]]] for r in reader]
    assert [r[0] for r in rows]==DATE_LIST
    assert rows[0]==['2022-01-07',1006680,413298,593382]
    assert rows[-2]==['2026-12-18',682756,423309,259447] and rows[-1]==['2026-12-25',684010,428269,255741]
    assert all(r[1]==r[2]+r[3] and min(r[1:])>=0 for r in rows)
    return rows
def outputs():
    rows=load()
    csvtext=HEADER+',weekly_total_change_thousand_barrels,weekly_commercial_change_thousand_barrels,weekly_spr_change_thousand_barrels,reference_52_weeks,change_52w_total_thousand_barrels,change_52w_commercial_thousand_barrels,change_52w_spr_thousand_barrels\n'
    for i,r in enumerate(rows):
        prev=[r[j]-rows[i-1][j] for j in (1,2,3)] if i else ['']*3
        old=[rows[i-52][0],*[r[j]-rows[i-52][j] for j in (1,2,3)]] if i>=52 else ['']*4
        csvtext+=','.join(map(str,[*r,*prev,*old]))+'\n'
    mjs='// Official EIA 2026-12-30 vintage, original thousand barrels.\nexport const crudeStocks='+json.dumps(rows,separators=(',',':'))+';\n'
    return {'eia-crude-data.mjs':mjs,'eia-crude-weekly.csv':csvtext}
def build(check=False):
    for name,value in outputs().items():
        p=ASSETS/name
        if check:assert p.read_text()==value,p
        else:p.write_text(value)
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--check',action='store_true');p.add_argument('--official-dir',type=Path);a=p.parse_args()
    if a.official_dir:assert DATA.read_text()==extract(a.official_dir)
    build(a.check)
