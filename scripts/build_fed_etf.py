"""Reproduce the Board's fixed December 10 2026 Z.1 ETF tables without network."""
from pathlib import Path
import csv, hashlib, io, json, sys
ROOT=Path(__file__).resolve().parents[1]
ASSETS=ROOT/'docs/assets'
RAW=ROOT/'data/fed-etf-20261210'
PINNED={
'S124_3_s.csv':'1a3b9d985104fbbc4a3fe9b723ba4be810c1188bd1f6792eb04b16de35bc245e',
'S124_3_s.txt':'20f3f2d03f6e7d38904ea7860510fd4de698ac5e1fdeef783df0e52ac79c93a8',
'S124_3_t.csv':'545a8b2f222be127b51b124be82585ffaf494f8920c592a9ba822aa5c0fb0173',
'S124_3_t.txt':'73b30fe84be7605b53e88f31af79441e3efa01d40c1d0248b3208a841822fb5f',
'S124_3_t_tu.csv':'3ab27fd84e89717fab36bfe656fb4ba79d2ae2447611f325110606937308f97d',
'S124_3_t_tu.txt':'d836dc054ed305b98202144dbb41034ed30796da5322132710a6ab696553c8f3',
}
KEYS=('total','debt','treasury','municipal','corporate_bonds','money_market','equities','miscellaneous','shares','domestic_equity','world_equity','commodity','hybrid','taxable_bond','municipal_bond')
CODES=('564090005','564022005','563061103','563062003','563063003','563034003','563064100','563093003','564090005','564091600','564092603','564091703','564091403','564091303','564091203')
MEASURES=('stock','saar','nsa')
ASSET_KEYS=('treasury','municipal','corporate_bonds','money_market','equities','miscellaneous')
DEBT_KEYS=ASSET_KEYS[:3]
OBJECTIVE_KEYS=KEYS[9:]
QUARTERS=[f'{year}:Q{q}' for year in range(2012,2027) for q in range(1,5) if (year,q)<=(2026,3)]
def load_one(name,measure):
    stem=RAW/name
    dic=[line.split('\t') for line in stem.with_suffix('.txt').read_text().splitlines() if line]
    codes=[x[0] for x in dic]
    if len(dic)!=15 or [x[2] for x in dic]!=[f'Line {i}' for i in range(1,16)]:
        raise ValueError('Unexpected official dictionary')
    unit_token={'stock':'amounts outstanding end of period','saar':'transactions at a seasonally adjusted annual rate','nsa':'transactions, not seasonally adjusted'}[measure]
    if any('Millions of dollars' not in x[4] or unit_token not in x[4] for x in dic):
        raise ValueError('Units or adjustment conventions differ')
    with stem.with_suffix('.csv').open(newline='') as f:
        reader=csv.reader(f);header=next(reader)
        if header!=['date',*codes]:raise ValueError('Unexpected CSV headers')
        out={}
        for row in reader:
            if row[0] not in QUARTERS:continue
            if row[0] in out or len(row)!=16:raise ValueError('Duplicate quarter or invalid row')
            values=[int(v) if v not in ('ND','') else None for v in row[1:]]
            if any(v is None for v in values):raise ValueError('Unexpected missing within reviewed window')
            lookup=dict(zip([c[2:-2] for c in codes],values))
            if values[0]!=values[8]:raise ValueError('Published duplicate total/issuance series differs')
            # The stock table orders money-market shares before equities,
            # while both transaction tables reverse these lines. Match by code.
            out[row[0]]=[lookup[c] for c in CODES]
    if sorted(out)!=QUARTERS:raise ValueError('Quarter coverage differs')
    return out
def residual(values,components):
    return values[KEYS.index('total')]-sum(values[KEYS.index(k)] for k in components)
def load():
    for name,digest in PINNED.items():
        if hashlib.sha256((RAW/name).read_bytes()).hexdigest()!=digest:raise ValueError('Unreviewed Board vintage')
    snapshots=[load_one(n,m) for n,m in zip(('S124_3_s','S124_3_t','S124_3_t_tu'),MEASURES)]
    rows=[]
    for q in QUARTERS:
        obs=[s[q] for s in snapshots]
        for i,values in enumerate(obs):
            if residual(values,ASSET_KEYS)!=0 or values[1]!=sum(values[KEYS.index(k)] for k in DEBT_KEYS):raise ValueError('Instrument reconciliation differs')
            if i!=1 and abs(residual(values,OBJECTIVE_KEYS))>2:raise ValueError('Objective rounding difference exceeds 2 million')
        rows.append([q,*obs])
    return rows
def outputs():
    rows=load()
    f=io.StringIO(newline='');w=csv.writer(f,lineterminator='\n')
    w.writerow(['quarter','category','stock_end_quarter_usd_millions','transactions_saar_usd_millions_annual_rate','transactions_nsa_usd_millions_quarter'])
    for q,*obs in rows:
        for i,k in enumerate(KEYS):w.writerow([q,k,*(o[i] for o in obs)])
    return {'fed-etf-quarterly.csv':f.getvalue(),'fed-etf-data.mjs':'// Board of Governors Z.1 2026-12-10, original integer USD millions in each distinct basis.\nexport const rows='+json.dumps(rows,separators=(',',':'))+';\n'}
if __name__=='__main__':
    for name,value in outputs().items():
        path=ASSETS/name
        if '--check' in sys.argv:assert path.read_text()==value,path
        else:path.write_text(value)
