"""Exact Treasury Fiscal Data v2 nominal note auction extract (original terms)."""
import argparse,csv,collections,hashlib,io,json,re,subprocess
from decimal import Decimal,ROUND_HALF_UP
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
DATA=ROOT/'data/treasury-auctions-20270101'
ASSETS=ROOT/'docs/assets'
HASHES={
'v2-2022-2026.json':'f37925542f491f2b045d6de41cc06d8573a30fdfd3f9d922e0a352f345f64f11',
'gap-2022-01-01.json':'f6b9e2a83aeeca869b50d0611b9fafa8eda3829b2f064bf62ad8e5a2aeca929b',
'gap-2025-02-01.json':'753a7bbc8650e8e05b5fd33e9bf959d80cd27a80c8c8280077ed2a3c797964a6',
'gap-2026-01-01.json':'305709d6c6b1aa831290b864ffb407efce0f375c61ccaa37d5086ad709bcc190'}
PDF_HASH={
'R_20220112_2.pdf':'b1d63f0fcf3369eb49d9e0e2fdeeee4b76875a47870643507638dd85fd4b1573',
'R_20260126_3.pdf':'6289e047d2f2e52b5be7fcdf464133e0a6012931f8f749f3c1908d9e9e934a89',
'R_20261208_2.pdf':'428a711cabd168c21fa02c2604f90815d77bd5f8b395732010b446a95726e078',
'R_20261228_1.pdf':'b4311bec79f7fe78853848b0730c07fce7205b3c409c6a9455ce7241f0171baa',
'R_20261228_4.pdf':'5278e294b2d4f0f627f8f14066265efc7b40d102de00c57207cb8d587f820ca5'}
TERMS=['2-Year','5-Year','10-Year']
# Preserve every original amount (dollars, par value) needed to explain the
# published identity. In particular v2 total-inside fields are null in 170
# earlier records. Derive inside awards only from the two observed subtotals.
AMOUNTS={
'offering':'offering_amt','dealer':'prim_deal_comp_par_awarded','direct':'dir_bid_comp_par_awarded','indirect':'indir_bid_comp_par_awarded',
'competitive':'subtot_comp_inside_awrd','noncompetitive':'subtot_noncomp_inside_awrd','soma':'soma_noncomp_par_awarded','fima':'fima_noncomp_par_awarded',
'grand':'grand_total_par_awarded','insidePublished':'total_par_inside_awarded','outsidePublished':'total_par_outside_awarded',
'insideRecognized':'total_par_inside_recog','competitiveRecognized':'subtot_comp_inside_recog','grandRecognized':'grand_total_par_recog',
'competitiveOutside':'subtot_comp_outside_awrd','noncompetitiveOutside':'subtot_noncomp_outside_awrd','outsideRecognized':'total_par_outside_recog'}
def read_source(name):
    p=DATA/name;raw=p.read_bytes()
    assert hashlib.sha256(raw).hexdigest()==HASHES[name],name
    x=json.loads(raw)
    assert len(x['data'])==x['meta']['count']==x['meta']['total-count'] and x['meta']['total-pages']==1
    return x['data']
def value(x):
    return None if x in ('null',None,'') else int(x)
def scaled(x,factor):
    if x in ('null',None,''):return None
    d=Decimal(x)*factor
    assert d==d.to_integral_value()
    return int(d)
def load():
    raw=read_source('v2-2022-2026.json')
    assert len(raw)==289 and sum(r['floating_rate']=='Yes' for r in raw)==61 and sum(r['inflation_protected']=='Yes' for r in raw)==50
    chosen=[r for r in raw if r['inflation_protected']=='No' and r['floating_rate']=='No' and r['pdf_filenm_comp_results']!='null' and r['high_yield']!='null']
    assert len(chosen)==178 and len({(r['cusip'],r['issue_date']) for r in chosen})==178
    assert collections.Counter(r['original_security_term'] for r in chosen)=={'2-Year':59,'5-Year':59,'10-Year':60}
    # Independently queried all Note auction rows in the three apparent gaps.
    expected=[('gap-2022-01-01.json','2022-01-25','5-Year','7-Year'),('gap-2025-02-01.json','2025-02-25','5-Year','7-Year'),('gap-2026-01-01.json','2026-01-26','2-Year','5-Year')]
    for f,date,residual,original in expected:
        candidates=[r for r in read_source(f) if r['comp_auction_close_date']==date and r['security_term']==residual and r['original_security_term']==original and r['reopening']=='Yes' and r['inflation_protected']=='No' and r['floating_rate']=='No']
        assert len(candidates)==1,(f,candidates)
    rows=[]
    for r in chosen:
        assert r['security_type']=='Note' and r['original_security_term'] in TERMS and r['security_desc'].endswith(' Note')
        assert '2022-01-01'<=r['comp_auction_close_date']<='2026-12-31' and r['pdf_filenm_comp_results'].startswith('R_'+r['comp_auction_close_date'].replace('-','')+'_')
        assert r['soma_inside_amt']=='No'
        row=dict(date=r['comp_auction_close_date'],recordDate=r['record_date'],issue=r['issue_date'],maturity=r['maturity_date'],cusip=r['cusip'],original=r['original_security_term'],remaining=r['security_term'],reopening=r['reopening']=='Yes',pdf=r['pdf_filenm_comp_results'],highYield=scaled(r['high_yield'],1000),cover=scaled(r['bid_to_cover_ratio'],100))
        row.update({k:value(r[field]) for k,field in AMOUNTS.items()})
        row['special']=row['original']=='5-Year' and row['remaining']=='2-Year'
        if row['original']=='2-Year':assert row['remaining']=='2-Year'
        if row['original']=='5-Year':assert row['remaining'] in ('5-Year','2-Year')
        if row['original']=='10-Year':assert row['remaining'] in ('10-Year','9-Year 10-Month','9-Year 11-Month')
        assert all(row[k] is not None and row[k]>=0 for k in ('offering','dealer','direct','indirect','competitive','noncompetitive','soma','fima','grand','competitiveRecognized','grandRecognized'))
        assert row['competitive']>0 and row['dealer']+row['direct']+row['indirect']==row['competitive']
        row['insideDerived']=row['competitive']+row['noncompetitive']
        assert row['insideDerived']+row['soma']==row['grand'] and row['fima']<=row['noncompetitive']
        if row['insidePublished'] is not None:assert row['insidePublished']==row['insideDerived']
        if row['insideRecognized'] is not None:
            assert int((Decimal(row['insideRecognized'])/row['insideDerived']*100).quantize(Decimal(1),rounding=ROUND_HALF_UP))==row['cover']
        rows.append(row)
    assert sum(r['special'] for r in rows)==1 and sum(r['insidePublished'] is None for r in rows)==170
    assert rows[0]['date']=='2022-01-12' and rows[-1]['date']=='2026-12-28'
    return rows
def verify_pdfs(folder):
    selected={r['pdf']:r for r in load()}
    for name,sha in PDF_HASH.items():
        p=folder/name;assert hashlib.sha256(p.read_bytes()).hexdigest()==sha
        text=subprocess.check_output(['pdftotext','-layout',str(p),'-'],text=True)
        r=selected[name]
        assert r['cusip'] in text and f"{r['highYield']/1000:.3f}" in text and f"{r['cover']/100:.2f}" in text
        # Exact competitive dealer/direct/indirect independently printed in
        # one row of each original Treasury result (old/new layout).
        for label,k in [('Primary Dealer','dealer'),('Direct Bidder','direct'),('Indirect Bidder','indirect')]:
            line=next(x for x in text.splitlines() if label in x)
            assert f"{r[k]:,}" in line,(name,k,line)
        for k in ('competitive','soma','grand','insideDerived'):
            if r[k]==0:continue
            assert f"{r[k]:,}" in text,(name,k)
        if f"{r['noncompetitive']:,}" not in text:
            # The earlier press format prints noncompetitive and FIMA on
            # separate lines, while v2's inside subtotal combines both.
            regular=next(x for x in text.splitlines() if x.strip().startswith('Noncompetitive'))
            fima=next(x for x in text.splitlines() if x.strip().startswith('FIMA (Noncompetitive)'))
            amount=lambda line:int(re.findall(r"\$([\d,]+)",line)[-1].replace(',',''))
            assert amount(regular)+amount(fima)==r['noncompetitive'],name
        # The unusual reopened residual 2Y was originally a 5Y issue in 2023.
        if r['special']:assert 'January 31, 2023' in text and 'January 31, 2028' in text
def outputs():
    rows=load()
    amount_headers=['offering_par_usd','primary_dealer_comp_awarded_usd','direct_comp_awarded_usd','indirect_comp_awarded_usd','competitive_inside_awarded_usd','noncompetitive_inside_awarded_usd','soma_noncompetitive_awarded_usd','fima_noncompetitive_awarded_usd','grand_total_awarded_usd','inside_total_awarded_published_usd','outside_total_awarded_published_usd','inside_total_recognized_published_usd','competitive_inside_recognized_usd','grand_total_recognized_usd','competitive_outside_awarded_usd','noncompetitive_outside_awarded_usd','outside_total_recognized_usd']
    fields=['auction_date','source_record_date','issue_date','maturity_date','cusip','original_security_term','offered_remaining_term','reopening','unusual_remaining_term','result_pdf_filename','high_yield_percent','bid_to_cover_ratio',*amount_headers,'inside_total_awarded_derived_usd','primary_dealer_share_percent','direct_share_percent','indirect_share_percent']
    assert len(amount_headers)==len(AMOUNTS)
    stream=io.StringIO(newline='');writer=csv.writer(stream,lineterminator='\n')
    writer.writerow(fields)
    for r in rows:
        writer.writerow([r[k] for k in ('date','recordDate','issue','maturity','cusip','original','remaining')]+['Yes' if r['reopening'] else 'No','Yes' if r['special'] else 'No',r['pdf'],f"{Decimal(r['highYield'])/1000:.3f}",f"{Decimal(r['cover'])/100:.2f}"]+[r[k] for k in AMOUNTS]+[r['insideDerived']]+[f"{Decimal(r[k])*100/r['competitive']:.8f}" for k in ('dealer','direct','indirect')])
    return {'treasury-auctions-data.mjs':'// U.S. Treasury Fiscal Data v2, retrieved 2027-01-01 UTC; auction history 2022–2026.\nexport const noteAuctions='+json.dumps(rows,separators=(',',':'))+';\n','treasury-note-auctions.csv':stream.getvalue()}
def build(check):
    for name,value in outputs().items():
        p=ASSETS/name
        if check:assert p.read_text()==value,p
        else:p.write_text(value)
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--check',action='store_true');p.add_argument('--verify-pdf-dir',type=Path);a=p.parse_args();build(a.check)
    if a.verify_pdf_dir:verify_pdfs(a.verify_pdf_dir)
