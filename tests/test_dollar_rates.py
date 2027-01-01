import csv,importlib.util,statistics,unittest,json,subprocess
from pathlib import Path
from decimal import Decimal
ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('builder',ROOT/'scripts/build_dollar_rates.py')
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
class DollarRatesTests(unittest.TestCase):
    def test_coverage_sources_pairs(self):
        q=m.load();m.build(True)
        with m.DATA.open() as f:raw=list(csv.DictReader(f))
        with (m.ASSETS/'treasury-daily.csv').open() as f:rates=list(csv.DictReader(f))
        rd={r['date']:r['broad_dollar_index'] for r in raw};td={r['date'] for r in rates}
        self.assertEqual([d for d,v in rd.items() if v and d not in td],['2022-04-15','2024-03-29','2025-04-18'])
        self.assertEqual([r['date'] for r in rates if not rd.get(r['date'])],['2023-11-10','2026-12-28','2026-12-29','2026-12-30','2026-12-31'])
        self.assertEqual(len(q),1243)
    def test_every_pair_csv_js_and_pearson(self):
        q=m.load()
        with (m.ASSETS/'dollar-rates-paired.csv').open() as f:rows=list(csv.DictReader(f))
        self.assertEqual(len(rows),1242)
        x=[];y={2:[],3:[]}
        for a,b,r in zip(q,q[1:],rows):
            self.assertEqual([r['previous_date'],r['date']],[a[0],b[0]])
            expected=(Decimal(b[1])/Decimal(a[1])-1)*100
            self.assertLessEqual(abs(Decimal(r['dollar_change_percent'])-expected),Decimal('0.00000000005'))
            x.append(float(expected))
            for i,k in [(2,'2y'),(3,'10y')]:
                self.assertEqual(int(r[k+'_change_bp']),b[i]-a[i]);y[i].append(b[i]-a[i])
        result=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import {levels,fullCorrelation as f,sample as s,changes} from './docs/assets/dollar-rates.mjs';console.log(JSON.stringify([levels,f(2),f(10),s(changes.length-1,60,2).coefficient,s(changes.length-1,60,10).coefficient]))"],cwd=ROOT,text=True))
        self.assertEqual(result[0],q)
        for i,actual in enumerate(result[1:]):
            key=2+i%2; n=len(x) if i<2 else 60
            self.assertAlmostEqual(actual,statistics.correlation(x[-n:],y[key][-n:]),places=12)
