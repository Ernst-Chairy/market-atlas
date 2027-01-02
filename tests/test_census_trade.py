import importlib.util,unittest,csv,hashlib
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('trade',ROOT/'scripts/build_census_trade.py')
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
class TradeTests(unittest.TestCase):
    def test_frozen_exact(self):
        m.build(True)
        for name,sha in [('monthly-source.csv','bcd8f92a673005fe4a74277ba017bb1c60026206ddc37a2c6d2c7333ed1a7d40'),('annual-source.csv','580e620fe77ac2ef11403b1bca42dc477636be8e3917871562b7615ee0312c70')]:
            self.assertEqual(hashlib.sha256((m.SRC/name).read_bytes()).hexdigest(),sha)
    def test_observed_residuals_and_comparisons(self):
        month,annual=m.load()
        self.assertEqual(sum(r[1] is not None for r in month),70)
        self.assertEqual(annual[-1][:5],['2026',10,-781743,-1088258,306515])
        self.assertEqual(annual[-2][:5],['2025',12,-931960,-1259620,327660])
        latest,prior,year_ago=month[-3],month[-4],month[-15]
        self.assertEqual([latest[i]-prior[i] for i in (1,2,3)],[-15732,-14552,-1180])
        self.assertEqual([latest[i]-year_ago[i] for i in (1,2,3)],[-82891,-84954,2062])
        self.assertEqual(sum(r[1] for r in month[-14:-2]),-921689)
        for r in month[-2:]:self.assertTrue(all(x is None for x in r[1:]))
