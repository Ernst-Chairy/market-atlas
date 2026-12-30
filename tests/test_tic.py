import unittest,subprocess,json
from pathlib import Path
from market_atlas.tic import read_snapshot,period,validate,render_js,ASSETS,MONTHS
class TICSnapshotTests(unittest.TestCase):
    def setUp(self):self.rows=read_snapshot('docs/assets/tic-monthly.csv')
    def test_snapshot_integrity_and_js(self):
        self.assertEqual(len(self.rows),35)
        self.assertEqual(len(MONTHS),35)
        self.assertEqual(Path('docs/assets/tic-data.mjs').read_text(),render_js(self.rows))
        self.assertEqual(self.rows[-1][:4],['2026-10',39485942,-29078,-254199])
    def test_signs_and_residual(self):
        r=period(self.rows,'total','2024-01','2024-01')
        self.assertEqual((r['change'],r['net'],r['valuation'],r['residual']),(171134,-38812,236482,-26536))
        r=period(self.rows,'total','2026-09','2026-09')
        self.assertEqual((r['change'],r['net'],r['valuation'],r['residual']),(-153965,191727,-504345,158653))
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
        for a,b,c in [('bad','2024-01','2024-02'),('total','2023-12','2024-02'),('total','2024-02','2024-01'),('total','2026-11','2026-11')]:
            with self.assertRaises(ValueError):period(self.rows,a,b,c)
        with self.assertRaises(ValueError):validate(self.rows[1:])
        self.rows[1][2]=None
        with self.assertRaises(ValueError):validate(self.rows)
