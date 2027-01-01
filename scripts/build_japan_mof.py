"""Pin MOF ITS source and produce the selected five-year weekly snapshot."""
import argparse,csv,datetime as dt,hashlib,io,json,re,subprocess
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
SOURCE=ROOT/'data/japan-mof-20261224/week.csv'
ASSETS=ROOT/'docs/assets'
CSV_SHA='eedb2caee24137172621ac41ae3321ba74ff868c0fbad7ea0cf7c535fa232d13'
PDF_SHA='e1e6c4d29168e4313d2a90ea715b6bd819c4d755b022ebd890fa524a76d06a60'
KEYS=['equity_acquisition','equity_disposition','equity_net','long_acquisition','long_disposition','long_net','subtotal_net','short_acquisition','short_disposition','short_net','total_net']
def parse_period(value):
    a,b=value.strip().split('～')
    y,m,d=map(int,a.split('．')); p=list(map(int,b.split('．')))
    return dt.date(y,m,d),dt.date(*(p if len(p)==3 else [y+(p[0]<m),*p]))
def load():
    raw=SOURCE.read_bytes()
    assert hashlib.sha256(raw).hexdigest()==CSV_SHA
    records=list(csv.reader(io.StringIO(raw.decode('cp932'))))
    assert 'December  24 , 2026' in records[1][19]
    assert 'Unit: 100 million Yen'==records[4][19]
    assert records[11][2:5]==['','',' Long-term debt securities']
    assert records[13][1:12]==['Acquisition','Disposition','Net','Acquisition','Disposition','Net','Net','Acquisition','Disposition','Net','Net']
    output=[]
    for r in records:
        if not re.match(r'^202[2-6]．',r[0]):continue
        a,b=parse_period(r[0]); assert (b-a).days==6
        assert len(r)==23
        if output: assert a==dt.date.fromisoformat(output[-1][1])+dt.timedelta(days=1)
        values=[int(x.replace(',','').strip()) if x.strip() else None for x in r[1:]]
        assert len(values)==22 and all(v is not None for v in values)
        for k in (0,11):
            z=values[k:k+11]
            for i in (0,3,7): assert abs(z[i]-z[i+1]-z[i+2])<=1
            assert abs(z[2]+z[5]-z[6])<=1 and abs(z[2]+z[5]+z[9]-z[10])<=1
        output.append([a.isoformat(),b.isoformat(),*values])
    assert len(output)==259 and output[0][:2]==['2022-01-02','2022-01-08'] and output[-1][:2]==['2026-12-13','2026-12-19']
    assert output[-1][2:]==[32368,32495,-127,82544,96161,-13617,-13743,14434,12987,1446,-12297,359466,356978,2488,67919,69898,-1980,508,34066,23747,10318,10827]
    return output
def verify_pdf(path,rows):
    assert hashlib.sha256(path.read_bytes()).hexdigest()==PDF_SHA
    s=subprocess.check_output(['pdftotext','-layout',str(path),'-'],text=True)
    assert re.search(r'December\s+24,\s+2026',s) and '100 million' in s
    vals=[]
    for line in s.splitlines():
        if not line.startswith('令和8年'):continue
        # Dates are the first whitespace-delimited Japanese field.
        numbers=[int(v.replace(',','')) for v in re.findall(r'-?\d[\d,]*',line.split(maxsplit=1)[1])]
        assert len(numbers)==11, (line,numbers)
        vals.append(numbers)
    assert len(vals)==10
    assert vals[:5]==[r[2:13] for r in rows[-5:]]
    assert vals[5:]==[r[13:] for r in rows[-5:]]
def build(check=False,pdf=None):
    rows=load()
    if pdf:verify_pdf(pdf,rows)
    b=io.StringIO(newline='');w=csv.writer(b,lineterminator='\n')
    w.writerow(['week_start','week_end',*[f'{d}_{k}_jpy_100million' for d in ('outward','inward') for k in KEYS]])
    w.writerows(rows)
    outputs={'japan-mof-weekly.csv':b.getvalue(),'japan-mof-data.mjs':'// Generated from MOF ITS weekly CSV (2026-12-24); exact 100 million JPY.\nexport const keys='+json.dumps(KEYS,separators=(',',':'))+';\nexport const weekly='+json.dumps(rows,separators=(',',':'))+';\n'}
    for n,t in outputs.items():
        p=ASSETS/n
        if check: assert p.read_text()==t,n
        else:p.write_text(t)
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--check',action='store_true');p.add_argument('--verify-pdf',type=Path);a=p.parse_args();build(a.check,a.verify_pdf)
