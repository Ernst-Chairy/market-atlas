"""Build a fixed CFTC Disaggregated Futures Only sample, no network."""
from pathlib import Path
import csv, datetime as dt, hashlib, io, json, sys
ROOT=Path(__file__).resolve().parents[1]
ASSETS=ROOT/'docs/assets'
SOURCE=ROOT/'data/cftc-cot/cot-2022-2026.csv'
PINNED='8c4c7ccefcdb2eb24940aa9262c711e13ab9ab3acc98d2164d1017a6cfe99909'
CODES=('088691','067651','002602')
KEYS=('producer','swap','managed','other','nonreportable')
FIELDS=[
 ('prod_merc_positions_long','prod_merc_positions_short',None),
 ('swap_positions_long_all','swap__positions_short_all','swap__positions_spread_all'),
 ('m_money_positions_long_all','m_money_positions_short_all','m_money_positions_spread'),
 ('other_rept_positions_long','other_rept_positions_short','other_rept_positions_spread'),
 ('nonrept_positions_long_all','nonrept_positions_short_all',None),
]
LABELS={
 '088691':{'GOLD - COMMODITY EXCHANGE INC.'},
 '067651':{'WTI-PHYSICAL - NEW YORK MERCANTILE EXCHANGE','CRUDE OIL, LIGHT SWEET - NEW YORK MERCANTILE EXCHANGE'},
 '002602':{'CORN - CHICAGO BOARD OF TRADE'},
}
def integer(value):
    if value is None or not value.isdecimal():
        raise ValueError(f'Expected source nonnegative integral contracts, got {value}')
    return int(value)
def reconcile(oi,positions,report_long,report_short):
    spread=sum(x[2] for x in positions[:4] if x[2] is not None)
    report_check=[sum(x[i] for x in positions[:4])+spread for i in (0,1)]
    if report_check!=[report_long,report_short]:
        raise ValueError('Reportable position reconciliation differs')
    side=[report_check[i]+positions[4][i] for i in (0,1)]
    if oi<=0 or side!=[oi,oi] or sum(x[0]-x[1] for x in positions)!=0:
        raise ValueError('Whole-market position reconciliation differs')
    return spread
def load():
    if hashlib.sha256(SOURCE.read_bytes()).hexdigest()!=PINNED:
        raise ValueError('Unreviewed source vintage')
    with SOURCE.open(newline='',encoding='utf-8-sig') as f:
        reader=csv.DictReader(f)
        expected=['id','market_and_exchange_names','report_date_as_yyyy_mm_dd','yyyy_report_week_ww','cftc_contract_market_code','contract_market_name','commodity_name','open_interest_all',*[v for x in FIELDS[:4] for v in x if v], 'tot_rept_positions_long_all','tot_rept_positions_short',*FIELDS[4][:2]]
        if reader.fieldnames!=expected:raise ValueError('Unexpected CFTC schema')
        records=list(reader)
    seen=set();dates={c:[] for c in CODES};out=[]
    for r in records:
        c=r['cftc_contract_market_code'];label=r['market_and_exchange_names'];day=dt.datetime.fromisoformat(r['report_date_as_yyyy_mm_dd']).date().isoformat()
        week=r['yyyy_report_week_ww']
        if c not in CODES or label not in LABELS[c] or not r['id'].endswith(c+'F') or not ('2022-01-01'<=day<'2027-01-01') or (c,day) in seen:raise ValueError('Unexpected contract, source ID, date or duplicate')
        seen.add((c,day));dates[c].append(day)
        oi=integer(r['open_interest_all'])
        positions=[[integer(r[k]) if k is not None else None for k in x] for x in FIELDS]
        rl,rs=integer(r['tot_rept_positions_long_all']),integer(r['tot_rept_positions_short'])
        reconcile(oi,positions,rl,rs)
        out.append([c,day,week,label,oi,positions,rl,rs])
    if len(out)!=786 or any(len(days)!=262 or days[0]!='2022-01-04' or days[-1]!='2026-12-28' for days in dates.values()):
        raise ValueError('Pinned market/date coverage differs')
    if len({tuple(days) for days in dates.values()})!=1:raise ValueError('Review differing date coverage before release')
    return out
def outputs():
    rows=load();f=io.StringIO(newline='');w=csv.writer(f,lineterminator='\n')
    w.writerow(['contract_market_code','report_date','cftc_report_week','source_market_name','category','single_sided_open_interest','reported_long','reported_short','reported_spreading','net_long_minus_short'])
    for code,day,week,label,oi,pos,rl,rs in rows:
        for key,(long,short,spread) in zip(KEYS,pos):
            w.writerow([code,day,week,label,key,oi,long,short,spread,long-short])
    return {'cftc-cot-positions.csv':f.getvalue(),'cftc-cot-data.mjs':'// Pinned official CFTC Disaggregated Futures Only, all maturities. Null = no separate spreading field.\nexport const rows='+json.dumps(rows,separators=(',',':'))+';\n'}
if __name__=='__main__':
    for name,value in outputs().items():
        path=ASSETS/name
        if '--check' in sys.argv:assert path.read_text()==value,path
        else:path.write_text(value)
