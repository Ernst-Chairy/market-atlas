import unittest,json,subprocess
from market_atlas.curves import read_snapshot
from market_atlas.curve_episodes import inversion_episodes,PAIRS

class EpisodeTests(unittest.TestCase):
    def setUp(self): self.rows=read_snapshot("docs/assets/treasury-daily.csv")
    def test_full_known_stats(self):
        expected={"10y2y":(541,4,703,4,537,-108,23),
                  "10y3m":(621,8,619,19,534,-189,75),
                  "10y5y":(419,25,804,25,207,-36,17)}
        for key,e in expected.items():
            r=inversion_episodes(self.rows,key,"2022-01-03","2026-12-31")
            self.assertEqual((r["negative"],r["flat"],r["positive"],len(r["episodes"]),r["longest"],r["minSpread"],r["latest"]["spread"]),e)
            self.assertEqual(sum(x["count"] for x in r["episodes"]),r["negative"])
            self.assertEqual(r["sample"],1248)
        r=inversion_episodes(self.rows,"10y2y","2022-01-03","2026-12-31")
        run=next(x for x in r["episodes"] if x["count"]==537)
        self.assertEqual((run["start"],run["lastNegative"],run["nextNonnegative"]["date"]),("2022-07-06","2024-08-26","2024-08-27"))
    def test_censor_and_zero_and_one_day(self):
        r=inversion_episodes(self.rows,"10y2y","2023-05-01","2023-05-05")
        self.assertEqual(r["longest"],5)
        self.assertTrue(r["episodes"][0]["leftCensored"] and r["episodes"][0]["rightCensored"])
        self.assertIsNone(r["episodes"][0]["nextNonnegative"])
        r=inversion_episodes(self.rows,"10y2y","2026-12-31","2026-12-31")
        self.assertEqual(r["longest"],0)
        self.assertEqual(r["sample"],1)
        self.assertEqual(r["minSpread"],23)
        zero=next(x for x in self.rows if x[8]==x[4])
        r=inversion_episodes(self.rows,"10y2y",zero[0],zero[0])
        self.assertEqual(r["flat"],1)
        self.assertEqual(r["episodes"],[])
        for a,b in [("2022-01-01","2026-12-31"),("2026-12-31","2022-01-03")]:
            with self.assertRaises(ValueError):inversion_episodes(self.rows,"10y2y",a,b)
    def test_python_js_independent_parity(self):
        ranges=[("2022-01-03","2026-12-31"),("2023-05-01","2023-05-05"),("2024-08-26","2024-08-27"),("2026-12-31","2026-12-31"),("2025-03-17","2025-04-17")]
        cases=[(k,a,b) for k in PAIRS for a,b in ranges]
        code="import {analyzeInversion} from './docs/assets/curve-episodes.mjs';console.log(JSON.stringify("+json.dumps(cases)+".map(x=>analyzeInversion(...x))));"
        actual=json.loads(subprocess.check_output(["node","--input-type=module","-e",code],text=True))
        self.assertEqual(actual,[inversion_episodes(self.rows,*case) for case in cases])
    def test_ties_no_fill_and_zero_separation(self):
        # Deliberately miniature unit-test fixture, not published market data.
        rows=[[d,0,0,0,100,0,0,0,100+v,0,0] for d,v in [("2024-01-04",-2),("2024-01-05",-2),("2024-01-08",0),("2024-01-09",-2),("2024-01-10",-2)]]
        r=inversion_episodes(rows,"10y2y",rows[0][0],rows[-1][0])
        self.assertEqual(r["longest"],2)
        self.assertEqual(r["minDate"],rows[0][0])
        self.assertEqual(r["episodes"][0]["nextNonnegative"],{"date":"2024-01-08","spread":0})
        self.assertTrue(r["episodes"][0]["leftCensored"])
        self.assertTrue(r["episodes"][1]["rightCensored"])
        rows[1][8]=None
        with self.assertRaises(ValueError):inversion_episodes(rows,"10y2y",rows[0][0],rows[-1][0])
