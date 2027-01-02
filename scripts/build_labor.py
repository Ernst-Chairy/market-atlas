"""Reproduce frozen BLS CPS levels and exact-calendar-year percentage point changes."""
import argparse,csv,hashlib,io,json
from decimal import Decimal
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];SOURCE=ROOT/'data/bls-labor-20270102';ASSETS=ROOT/'docs/assets'
SERIES={
'unemployment':('LNS14000000','d079ddff4b10e5e25e61ff6254cc6da31f021e2f9029e1021ec8f756140561b7'),
'participation':('LNS11300000','b33aef5d990897ec6186add19ee946def4051b006894274a7cf89e87e69dddc5'),
'employment':('LNS12300000','9ee95602b6317524b640253511c0c139a93d2011e017ccfe8f1e8c8b0e4acf9f')}
months=lambda a,b:[f'{y}-{m:02}' for y in range(a,b+1) for m in range(1,13)]
fields=['month','status','unemployment_pct','participation_pct','employment_pct','unemployment_yoy_pp','participation_yoy_pp','employment_yoy_pp','implied_employment_pct','observed_minus_implied_pp']
def source(key):
    sid,sha=SERIES[key];raw=(SOURCE/(sid+'.json')).read_bytes();assert hashlib.sha256(raw).hexdigest()==sha
    d=json.loads(raw);assert d['status']=='REQUEST_SUCCEEDED';s,=d['Results']['series'];assert s['seriesID']==sid
    values={}
    for r in s['data']:
        assert r['period'] in {f'M{x:02}' for x in range(1,13)}
        month=r['year']+'-'+r['period'][1:];assert month not in values
        if r['value']=='-':
            assert month=='2025-10' and any(x.get('code')=='9' for x in r['footnotes'])
            values[month]=None
        else:
            value=Decimal(r['value']);assert 0<=value<=100 and value==value.quantize(Decimal('.1'))
            values[month]=value
    assert sorted(values)==months(2021,2026)[:-1] and sum(x is None for x in values.values())==1
    return values
def rows():
    sources=[source(k) for k in SERIES]
    rs=[]
    for m in months(2022,2026):
        a=[s.get(m) for s in sources];prior=f'{int(m[:4])-1}{m[4:]}';p=[s.get(prior) for s in sources]
        assert all(x is not None for x in a) or all(x is None for x in a)
        status='not_published' if m not in sources[0] else 'missing_current' if a[0] is None else 'available'
        deltas=[v-w if v is not None and w is not None else None for v,w in zip(a,p)]
        u,l,e=a
        implied=None if u is None else l*(1-u/100)
        residual=None if implied is None else e-implied
        rs.append(dict(zip(fields,[m,status,*a,*deltas,implied,residual])))
    assert len(rs)==60 and sum(r['status']=='available' for r in rs)==58
    assert sum(r['unemployment_yoy_pp'] is not None for r in rs)==57
    assert [rs[-2][k] for k in fields[2:8]]==list(map(Decimal,['4.0','61.8','59.3','-.5','-.7','-.3']))
    return rs
def build(check=False):
    values=rows();b=io.StringIO(newline='');w=csv.DictWriter(b,fieldnames=fields,lineterminator='\n');w.writeheader();w.writerows(values)
    js='// Frozen BLS CPS percent levels; CSV keeps exact decimals.\nexport const laborRows='+json.dumps(values,default=str,separators=(',',':'))+';\n'
    for name,value in [('bls-labor-monthly.csv',b.getvalue()),('labor-data.mjs',js)]:
        p=ASSETS/name
        if check:assert p.read_text()==value
        else:p.write_text(value)
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--check',action='store_true');build(p.parse_args().check)
