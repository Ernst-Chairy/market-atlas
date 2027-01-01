import importlib.util, csv, json, subprocess, unittest
from decimal import Decimal
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('issuer',ROOT/'scripts/build_fed_issuance.py')
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
class FedIssuanceTests(unittest.TestCase):
    def test_source_identity_and_ranges(self):
        q,mth=m.load();m.build(True)
        self.assertEqual(len(q),120);self.assertEqual(len(mth),393)
        self.assertEqual(q[-1],['2026Q3',-16448,26709,43157,21640,21517])
        self.assertEqual(mth[-1],['2026-09-30',98,451])
        self.assertEqual(len([r for r in q if r[0]>='2012Q1']),59)
        self.assertEqual(len([r for r in mth if r[0]>='2022']),57)
        self.assertTrue(any(r[1]<0 for r in q))
        self.assertTrue(any(r[1]>0 for r in q))
        for r in q:
            self.assertLessEqual(abs(r[1]-r[2]+r[3]),1)
            self.assertLessEqual(abs(r[3]-r[4]-r[5]),1)
    def test_original_csv_js_parity(self):
        q,mo=m.load()
        js=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import {quarterly,monthly} from './docs/assets/fed-issuance-data.mjs';console.log(JSON.stringify([quarterly,monthly]))"],cwd=ROOT,text=True))
        self.assertEqual(js,[q,mo])
        for freq,rows in [('quarterly',q),('monthly',mo)]:
            csv_rows=list(csv.reader((ROOT/f'docs/assets/fed-issuance-{freq}.csv').open()))[1:]
            self.assertEqual([[r[0],*[int(Decimal(x)*100) for x in r[1:]]] for r in csv_rows],rows)
