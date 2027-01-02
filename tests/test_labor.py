import csv,json,unittest,sys
from pathlib import Path
from fractions import Fraction
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'scripts'))
import build_labor as b
class LaborTests(unittest.TestCase):
 def test_frozen_reproduction(self):b.build(True)
 def test_independent_raw_values_and_calendar(self):
    by=[]
    for sid,_ in b.SERIES.values():
        d=json.loads((b.SOURCE/(sid+'.json')).read_bytes())['Results']['series'][0]['data']
        by.append({x['year']+'-'+x['period'][1:]:None if x['value']=='-' else Fraction(x['value']) for x in d})
    with (b.ASSETS/'bls-labor-monthly.csv').open() as f:r=list(csv.DictReader(f))
    self.assertEqual(len(r),60)
    self.assertEqual(sum(x['status']=='available' for x in r),58)
    for row in r:
        m=row['month'];prior=str(int(m[:4])-1)+m[4:]
        values=[x.get(m) for x in by]
        for i,k in enumerate(('unemployment','participation','employment')):
            v=values[i];old=by[i].get(prior)
            self.assertEqual(Fraction(row[k+'_pct']) if row[k+'_pct'] else None,v)
            self.assertEqual(Fraction(row[k+'_yoy_pp']) if row[k+'_yoy_pp'] else None,v-old if v is not None and old is not None else None)
        if values[0] is None:self.assertEqual(row['implied_employment_pct'],'');self.assertEqual(row['observed_minus_implied_pp'],'')
        else:
            u,l,e=values;implied=l*(1-u/100)
            self.assertEqual(Fraction(row['implied_employment_pct']),implied)
            self.assertEqual(Fraction(row['observed_minus_implied_pp']),e-implied)
    self.assertEqual(r[-2]['observed_minus_implied_pp'],'-0.028');self.assertEqual(r[-1]['status'],'not_published')
