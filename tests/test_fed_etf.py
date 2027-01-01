import csv, importlib.util, json, subprocess, unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('fed_etf_builder',ROOT/'scripts/build_fed_etf.py')
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
class FedEtfTests(unittest.TestCase):
    def test_pinned_59_quarters_and_proper_reconciliation(self):
        for name,value in m.outputs().items():self.assertEqual((ROOT/'docs/assets'/name).read_text(),value)
        rows=m.load();self.assertEqual(len(rows),59)
        self.assertEqual((rows[0][0],rows[-1][0]),('2012:Q1','2026:Q3'))
        self.assertEqual(len([r for r in rows if r[0]>='2022:Q1']),19)
        for q,*series in rows:
            self.assertEqual(sum(len(x) for x in series),45)
            for i,v in enumerate(series):
                self.assertEqual(m.residual(v,m.ASSET_KEYS),0)
                self.assertEqual(v[1],sum(v[m.KEYS.index(k)] for k in m.DEBT_KEYS))
                self.assertEqual(v[0],v[8])
                if i!=1:self.assertLessEqual(abs(m.residual(v,m.OBJECTIVE_KEYS)),2)
        q,*series=rows[-1]
        self.assertEqual([v[0] for v in series],[16149621,1966405,499961])
        self.assertEqual([v[m.KEYS.index('equities')] for v in series],[13133973,1212181,311405])
        self.assertEqual([v[m.KEYS.index('money_market')] for v in series],[63499,10668,2667])
        self.assertEqual([m.residual(v,m.OBJECTIVE_KEYS) for v in series],[-1,86757,0])
        self.assertEqual(max(abs(m.residual(r[2],m.OBJECTIVE_KEYS)) for r in rows),176440)
        self.assertNotEqual(series[2][0],series[1][0]/4)
    def test_js_csv_parity_all_2655_cells(self):
        code="import {keys,quarters,observation} from './docs/assets/fed-etf.mjs';console.log(JSON.stringify(quarters.flatMap(q=>keys.map(k=>observation(q,k)))))"
        js=json.loads(subprocess.check_output(['node','--input-type=module','-e',code],cwd=ROOT,text=True))
        with (ROOT/'docs/assets/fed-etf-quarterly.csv').open() as f:rows=list(csv.DictReader(f))
        self.assertEqual(len(js),885);self.assertEqual(len(rows),885)
        for j,r in zip(js,rows):
            self.assertEqual((j['quarter'],j['key']),(r['quarter'],r['category']))
            self.assertEqual([j['stock'],j['saar'],j['nsa']],[int(r[k]) for k in ('stock_end_quarter_usd_millions','transactions_saar_usd_millions_annual_rate','transactions_nsa_usd_millions_quarter')])
