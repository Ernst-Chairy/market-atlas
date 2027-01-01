import unittest,subprocess,json,hashlib
from pathlib import Path
from market_atlas.tic import read_snapshot,period,validate,render_js,ASSETS,MONTHS
class TICSnapshotTests(unittest.TestCase):
    def setUp(self):self.rows=read_snapshot('docs/assets/tic-monthly.csv')
    def test_snapshot_integrity_and_js(self):
        self.assertEqual(len(self.rows),46)
        self.assertEqual(len(MONTHS),46)
        self.assertEqual(Path('docs/assets/tic-data.mjs').read_text(),render_js(self.rows))
        self.assertEqual(self.rows[-1][:4],['2026-10',39485942,-29078,-254199])
    def test_signs_and_residual(self):
        r=period(self.rows,'total','2024-01','2024-01')
        self.assertEqual((r['change'],r['net'],r['valuation'],r['residual']),(171134,-38812,236482,-26536))
        r=period(self.rows,'total','2026-09','2026-09')
        self.assertEqual((r['change'],r['net'],r['valuation'],r['residual']),(-153965,191727,-504345,158653))
    def test_baseline_and_prior_snapshot_exact(self):
        self.assertEqual(self.rows[0],['2023-01',24186425,None,None,6364842,None,None,1192546,None,None,3928463,None,None,12700574,None,None])
        lines=Path('docs/assets/tic-monthly.csv').read_bytes().splitlines(keepends=True)
        self.assertEqual(hashlib.sha256(b''.join(lines[:1]+lines[12:])).hexdigest(),'8d7ad0887b3ac4af36a6992b566c19f960f85273a9456753fcb5cf6cbea80e19')
        self.assertEqual(lines[1].count(b'n.a.'),10)
        malformed=[row[:] for row in self.rows]
        malformed[0][2]=0
        with self.assertRaises(ValueError):validate(malformed)
        self.assertEqual(period(self.rows,'total','2023-02','2023-02')['opening'],24186425)
    def test_extended_period_research_values(self):
        expected={
            'total':(15299517,4985418,9240797,1073302),
            'treas':(1530903,1807721,-222559,-54259),
            'agcy':(221903,413280,-152150,-39227),
            'corp':(1447347,1378792,-79793,148348),
            'eqty':(12099364,1385625,9695299,1018440),
        }
        for asset,values in expected.items():
            r=period(self.rows,asset,'2023-02','2026-10')
            self.assertEqual(tuple(r[key] for key in ('change','net','valuation','residual')),values)
    def test_every_period_reconciles_and_assets_add(self):
        for start in MONTHS[1:]:
            for end in MONTHS[MONTHS.index(start):]:
                outputs=[period(self.rows,a,start,end) for a in ASSETS]
                for r in outputs:
                    self.assertEqual(r['change'],r['net']+r['valuation']+r['residual'])
                    self.assertEqual(r['residual'],sum(x['residual'] for x in r['ledger']))
                for k in ('opening','closing','change','net','valuation','residual'):
                    self.assertEqual(outputs[0][k],sum(r[k] for r in outputs[1:]))
    def test_independent_js_parity(self):
        for asset in ASSETS:
            code=f"import {{dates,period}} from './docs/assets/tic.mjs';console.log(JSON.stringify(dates.map(d=>period('{asset}',d,d))));"
            actual=json.loads(subprocess.check_output(['node','--input-type=module','-e',code],text=True))
            self.assertEqual(actual,[period(self.rows,asset,d,d) for d in MONTHS[1:]])
    def test_no_implicit_fill_or_invalid_dates(self):
        for a,b,c in [('bad','2024-01','2024-02'),('total','2023-01','2024-02'),('total','2024-02','2024-01'),('total','2026-11','2026-11')]:
            with self.assertRaises(ValueError):period(self.rows,a,b,c)
        with self.assertRaises(ValueError):validate(self.rows[1:])
        self.rows[1][2]=None
        with self.assertRaises(ValueError):validate(self.rows)
