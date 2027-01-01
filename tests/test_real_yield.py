import csv, unittest, importlib.util, json, subprocess
from pathlib import Path
root=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('treasury_real',root/'scripts/build_treasury_real.py')
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
class RealYieldTests(unittest.TestCase):
    def test_reproducible_exact_sources_and_join(self):
        for name,value in m.outputs().items():self.assertEqual((root/'docs/assets'/name).read_text(),value)
        with (root/'docs/assets/treasury-real-comparison.csv').open() as f:rows=list(csv.DictReader(f))
        self.assertEqual(len(rows),1248)
        self.assertEqual((rows[0]['date'],rows[-1]['date']),('2022-01-03','2026-12-31'))
        self.assertEqual(rows[0]['10y_real_bp'],'-97')
        self.assertEqual(rows[-1]['10y_breakeven_proxy_bp'],'220')
        for r in rows:
            for t in m.TENORS:self.assertEqual(int(r[f'{t}y_nominal_bp'])-int(r[f'{t}y_real_bp']),int(r[f'{t}y_breakeven_proxy_bp']))
    def test_null_and_negative_yields(self):
        self.assertIsNone(m.basis_points('N/A'));self.assertEqual(m.basis_points('-0.97'),-97)
        self.assertEqual(m.join({'day':[100,None,0,None,20]},{'day':[None,-10,-20,None,0]})[0][-5:],[None,None,20,None,20])
        self.assertEqual(m.join({}, {'day':[0,0,0,0,0]})[0][-5:],[None]*5)
    def test_js_parity_all_6240(self):
        code="""import {dates,maturities,observation} from './docs/assets/real-yield.mjs';console.log(JSON.stringify(dates.map(d=>maturities.map(m=>observation(d,m)))))"""
        js=json.loads(subprocess.check_output(['node','--input-type=module','-e',code],cwd=root,text=True))
        with (root/'docs/assets/treasury-real-comparison.csv').open() as f:rows=list(csv.DictReader(f))
        for r,day in zip(rows,js):
            for t,p in zip(m.TENORS,day):self.assertEqual(p,dict(date=r['date'],nominal=int(r[f'{t}y_nominal_bp']),real=int(r[f'{t}y_real_bp']),proxy=int(r[f'{t}y_breakeven_proxy_bp'])))
