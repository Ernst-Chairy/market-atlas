import csv,json,unittest
from decimal import Decimal
from fractions import Fraction
from pathlib import Path
import sys
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
import build_cpi
class CpiTests(unittest.TestCase):
 def test_frozen_reproducible(self):
    build_cpi.build(True)
 def test_independent_source_and_yoy(self):
    data={}
    for key in ('headline','core'):
        records=json.loads((ROOT/'data/bls-cpi-20270101'/f'{key}.json').read_text())['Results']['series'][0]['data']
        data[key]={r['year']+'-'+r['period'][1:]:Fraction(r['value']) for r in records if r['value']!='-'}
        self.assertEqual(len(data[key]),70)
    with (ROOT/'docs/assets/bls-cpi-comparison.csv').open() as f:rows=list(csv.DictReader(f))
    with (ROOT/'docs/assets/treasury-real-comparison.csv').open() as f:daily=list(csv.DictReader(f))
    self.assertEqual(len(rows),60)
    self.assertEqual({r['month']:r['cpi_status'] for r in rows if r['cpi_status']!='available'},{'2025-10':'missing_current','2026-10':'missing_prior','2026-12':'not_published'})
    for row in rows:
        m=row['month'];prev=str(int(m[:4])-1)+m[4:]
        for k,d in data.items():
            present=d.get(m);prior=d.get(prev)
            self.assertEqual(Fraction(row[k+'_index']) if row[k+'_index'] else None,present)
            self.assertEqual(Fraction(row[k+'_prior']) if row[k+'_prior'] else None,prior)
            if present is None or prior is None:self.assertEqual(row[k+'_yoy_pct'],'')
            else:self.assertLessEqual(abs(Fraction(row[k+'_yoy_pct'])-100*(present/prior-1)),Fraction(1,20000))
        last=max((d for d in daily if d['date'].startswith(m)),key=lambda d:d['date'])
        self.assertEqual(row['treasury_date'],last['date'])
        for t in ('5y','10y'):
            self.assertEqual(int(row[t+'_proxy_bp']),int(last[t+'_nominal_bp'])-int(last[t+'_real_bp']))
    self.assertEqual(rows[-2]['headline_yoy_pct'],'3.6770')
    self.assertEqual(rows[-2]['core_yoy_pct'],'2.8881')
