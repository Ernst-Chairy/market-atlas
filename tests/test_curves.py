import unittest
from pathlib import Path
import json,subprocess
from datetime import date
from market_atlas.curves import read_snapshot,comparison,render_js
class CurveTests(unittest.TestCase):
    def setUp(self):
        self.rows=read_snapshot("docs/assets/treasury-monthly.csv")
    def test_complete_monthly_series_and_js_exact(self):
        rows=self.rows
        self.assertEqual(len(rows),36)
        self.assertEqual([r[0][:7] for r in rows],[f"{y}-{m:02}" for y in range(2022,2025) for m in range(1,13)])
        self.assertEqual(rows[0][0],"2022-01-31")
        self.assertEqual(rows[-1][0],"2024-12-31")
        self.assertTrue(all(len(r)==11 and all(type(v) is int and 0<=v<=600 for v in r[1:]) for r in rows))
        self.assertEqual(Path("docs/assets/treasury-data.mjs").read_text(),render_js(rows))
        self.assertEqual(len({r[0] for r in rows}),36)
    def test_historical_anchor_and_exact_spreads(self):
        a,b=self.rows[-1],self.rows[17]
        self.assertEqual(b[0],"2023-06-30")
        self.assertEqual(a[8],458);self.assertEqual(b[8],381)
        self.assertEqual(comparison(a,b),{"a10_2":33,"b10_2":-106,"change":139,"a10_3":21,"b10_3":-162,"deltas":[-106,-123,-124,-62,-22,25,51,77,80,93]})
        self.assertEqual(comparison(b,a)["change"],-139)
        self.assertEqual(comparison(a,a)["deltas"],[0]*10)
    def test_all_pairs_python_js_parity_and_chart_bounds(self):
        # 1296 pairs, independently calculated in both languages.
        code="import {rows,compare} from './docs/assets/curves.mjs';console.log(JSON.stringify(rows.flatMap(a=>rows.map(b=>compare(a,b)))))"
        js=json.loads(subprocess.check_output(["node","--input-type=module","-e",code],text=True))
        self.assertEqual(js,[comparison(a,b) for a in self.rows for b in self.rows])
        spreads=[r[8]-r[4] for r in self.rows]
        self.assertTrue(all(-150<=s<=150 for s in spreads))
if __name__=="__main__":unittest.main()
