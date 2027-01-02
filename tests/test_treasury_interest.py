import csv,sys,unittest
from pathlib import Path
from collections import defaultdict
from fractions import Fraction
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'scripts'))
import build_treasury_interest as b
class Interest(unittest.TestCase):
 def test_reproducible(self):b.build(True)
 def test_independent_rational_aggregation(self):
    with (ROOT/'docs/assets/treasury-interest-leaf.csv').open() as f:src=list(csv.DictReader(f))
    self.assertEqual(len(src),2698)
    with (ROOT/'docs/assets/treasury-interest-monthly.csv').open() as f:months=list(csv.DictReader(f))
    self.assertEqual(len(months),71);self.assertEqual(months[-1]['record_date'],'2026-11-30')
    sums=defaultdict(lambda:[Fraction(0),Fraction(0)])
    for r in src:
        key=(r['record_date'],r['expense_catg_desc']);sums[key][0]+=Fraction(r['month_expense_amt']);sums[key][1]+=Fraction(r['fytd_expense_amt'])
    prev={}
    for row in months:
        date=row['record_date'];p=sums[(date,b.PUBLIC)];g=sums[(date,b.GAS)]
        for idx,mode in enumerate(('month','fytd')):
            self.assertEqual([Fraction(row[f'{k}_{mode}_usd']) for k in ['public','gas','total']],[p[idx],g[idx],p[idx]+g[idx]])
        for k,v in [('public',p),('gas',g)]:
            if date[5:7]=='10':self.assertEqual(v[1],v[0])
            elif k in prev:self.assertEqual(v[1]-prev[k],v[0])
            prev[k]=v[1]
    self.assertEqual(Fraction(months[-1]['total_month_usd'])-Fraction(months[-13]['total_month_usd']),Fraction('33489103020.99'))
    self.assertEqual(months[-1]['total_fytd_usd'],'245204998430.90')
    self.assertEqual(next(r['total_fytd_usd'] for r in months if r['record_date']=='2026-09-30'),'1360396866366.01')
    self.assertTrue(any(Fraction(r['month_expense_amt'])<0 for r in src))
 def test_published_residuals_preserved(self):
    _,l,g=b.aggregate(b.load());self.assertEqual(len(l),10);self.assertEqual(len(g),6)
    self.assertEqual(max(abs(v) for _,_,v in l),Fraction('6199829.47'))
    for rows in (l,g):
        by_category=defaultdict(lambda:Fraction(0))
        for date,key,v in rows:by_category[date,key[0]]+=Fraction(v)
        self.assertTrue(all(v==0 for v in by_category.values()))
