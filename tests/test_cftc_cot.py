import csv, importlib.util, json, subprocess, unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('cot_builder',ROOT/'scripts/build_cftc_cot.py')
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
class CftcCotTests(unittest.TestCase):
    def test_pinned_source_and_exact_reconciliation(self):
        for name,value in m.outputs().items():self.assertEqual((ROOT/'docs/assets'/name).read_text(),value)
        rows=m.load();self.assertEqual(len(rows),786)
        self.assertEqual(len({(r[0],r[1]) for r in rows}),786)
        for code,date,week,label,oi,positions,rl,rs in rows:
            spreading=m.reconcile(oi,positions,rl,rs)
            self.assertEqual(oi,rl+positions[-1][0]);self.assertEqual(oi,rs+positions[-1][1])
            self.assertEqual(spreading,sum(x[2] or 0 for x in positions[:4]))
            self.assertEqual(sum(x[0]-x[1] for x in positions),0)
            self.assertIsNone(positions[0][2]);self.assertIsNone(positions[-1][2])
        by={(r[0],r[1]):r for r in rows}
        gold=by['088691','2026-12-28'];self.assertEqual(gold[4],370175)
        self.assertEqual(gold[5][2],[127759,23286,34780])
        self.assertEqual(by['067651','2026-12-28'][4],1840127)
        self.assertEqual(by['002602','2026-12-28'][4],1856045)
        self.assertNotIn(('088691','2026-12-30'),by);self.assertNotIn(('088691','2026-12-23'),by)
    def test_js_and_long_csv_parity(self):
        code="import {codes,dates,observation} from './docs/assets/cftc-cot.mjs';console.log(JSON.stringify(codes.flatMap(c=>dates(c).map(d=>observation(c,d)))))"
        js=json.loads(subprocess.check_output(['node','--input-type=module','-e',code],cwd=ROOT,text=True))
        with (ROOT/'docs/assets/cftc-cot-positions.csv').open() as f:rows=list(csv.DictReader(f))
        self.assertEqual(len(js),786);self.assertEqual(len(rows),3930)
        mapping={(r['contract_market_code'],r['report_date'],r['category']):r for r in rows}
        for o in js:
            self.assertEqual(o['totalLong'],o['oi']);self.assertEqual(o['totalShort'],o['oi']);self.assertEqual(o['netBalance'],0)
            for p in o['positions']:
                r=mapping[o['code'],o['date'],p['category']]
                self.assertEqual((r['cftc_report_week'],r['source_market_name']),(o['week'],o['label']))
                self.assertEqual([int(r[k]) for k in ('single_sided_open_interest','reported_long','reported_short','net_long_minus_short')],[o['oi'],p['long'],p['short'],p['net']])
                self.assertEqual(None if not r['reported_spreading'] else int(r['reported_spreading']),p['spread'])
                self.assertAlmostEqual(p['share'],100*p['net']/o['oi'],places=12)
    def test_reject_bad_integrality_reconciliation(self):
        for v in ('','-1','1.2',None):
            with self.assertRaises(ValueError):m.integer(v)
        p=[[5,5,None],[1,1,1],[1,1,1],[1,1,1],[1,1,None]]
        self.assertEqual(m.reconcile(12,p,11,11),3)
        with self.assertRaises(ValueError):m.reconcile(13,p,11,11)
