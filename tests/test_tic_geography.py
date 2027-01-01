import unittest, hashlib, subprocess, json
from pathlib import Path
from market_atlas.tic_geography import read_snapshot,render_js,validate,LOCATIONS
from market_atlas.tic import ASSETS,MONTHS,period

class GeographyTests(unittest.TestCase):
    def setUp(self): self.data=read_snapshot("docs/assets/tic-geography.csv")
    def test_snapshot(self):
        self.assertEqual(len(self.data),5)
        self.assertEqual(sum(map(len,self.data.values())),230)
        self.assertEqual(Path("docs/assets/tic-geography-data.mjs").read_text(),render_js(self.data))
        self.assertEqual(self.data["13005"][-1][:4],["2026-10",4101616,-49216,-42762])
        self.assertEqual(self.data["41408"][-1][:4],["2026-10",1074986,-11015,3275])
        for rows in self.data.values(): self.assertEqual(rows[0].count(None),10)
    def test_periods_and_disclosed_rounding(self):
        for code,rows in self.data.items():
            for a in ASSETS:
                for start in MONTHS[1:]:
                    for end in MONTHS[MONTHS.index(start):]:
                        r=period(rows,a,start,end)
                        self.assertEqual(r["change"],r["net"]+r["valuation"]+r["residual"])
                        self.assertEqual(r["residual"],sum(m["residual"] for m in r["ledger"]))
        for row in self.data["11703"]:
            d=row[1]-sum(row[1+3*k] for k in range(1,5))
            self.assertEqual(d,-1 if row[0] in ["2023-08","2025-12"] else 0)
    def test_missing_and_known_values(self):
        for rows in self.data.values():
            with self.assertRaises(ValueError):period(rows,"total","2023-01","2026-10")
            with self.assertRaises(ValueError):period(rows,"total","2026-10","2026-09")
        self.data["13005"][0][2]=0
        with self.assertRaises(ValueError):validate(self.data)
        r=period(self.data["41408"],"treas","2023-02","2026-10")
        self.assertEqual((r["change"],r["net"]),(-320132,-336325))
    def test_js_parity(self):
        script="import {geographicPeriod,locations} from './docs/assets/tic-geography.mjs';import {dates,assets} from './docs/assets/tic.mjs'; console.log(JSON.stringify(locations.flatMap(l=>assets.flatMap(a=>dates.map(d=>geographicPeriod(l.code,a,d,d))))))"
        actual=json.loads(subprocess.check_output(["node","--input-type=module","-e",script],text=True))
        self.assertEqual(actual,[period(rows,a,d,d) for rows in self.data.values() for a in ASSETS for d in MONTHS[1:]])
