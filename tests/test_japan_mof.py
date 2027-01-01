import csv,unittest,sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'scripts'))
import build_japan_mof as m
class JapanMOFTests(unittest.TestCase):
    def test_raw_and_generated_match(self):
        m.build(True); rows=m.load()
        with (m.ASSETS/'japan-mof-weekly.csv').open() as f: out=list(csv.reader(f))
        self.assertEqual(len(out),260); self.assertEqual(len(out[0]),24)
        self.assertEqual(out[1:],[[str(v) for v in r] for r in rows])
    def test_period_cross_year_and_no_invented_observations(self):
        self.assertEqual(tuple(map(str,m.parse_period('2023．12．31～2024．1．6'))),('2023-12-31','2024-01-06'))
        rows=m.load()
        self.assertEqual(len(rows),259); self.assertEqual(len({r[1] for r in rows}),259)
        self.assertEqual(rows[-1][12],-12297);self.assertEqual(rows[-1][23],10827)
    def test_official_rounding_and_window(self):
        rows=m.load();self.assertEqual(rows[-1][4]+rows[-1][7]+rows[-1][11]-rows[-1][12],-1)
        self.assertEqual(sum(r[12] for r in rows[-4:]),5055)
        self.assertEqual(sum(r[23] for r in rows[-13:]),40282)
