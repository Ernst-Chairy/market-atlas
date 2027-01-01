import csv, importlib.util, json, subprocess, unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('treasury_bills_builder',ROOT/'scripts/build_treasury_bills.py')
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
class TreasuryBillTests(unittest.TestCase):
    def test_reproducible_sources_and_complete_gaps(self):
        for name,value in m.outputs().items():
            self.assertEqual((ROOT/'docs/assets'/name).read_text(),value)
        with (ROOT/'docs/assets/treasury-bill-quotes.csv').open() as f: rows=list(csv.DictReader(f))
        self.assertEqual(len(rows),8736)
        unique={(r['date'],r['maturity_weeks']) for r in rows}
        self.assertEqual(len(unique),8736)
        valid=[r for r in rows if r['coupon_minus_discount_bp']!='']
        self.assertEqual(len(valid),7757)
        self.assertEqual(len(rows)-len(valid),979)
        for r in valid:
            self.assertEqual(int(r['coupon_equivalent_bp'])-int(r['bank_discount_bp']),int(r['coupon_minus_discount_bp']))
        for r in rows:
            if not r['coupon_minus_discount_bp']:
                self.assertEqual((r['coupon_equivalent_bp'],r['bank_discount_bp']),('',''))
        d={(r['date'],r['maturity_weeks']):r for r in rows}
        self.assertEqual(d['2026-12-31','4']['coupon_minus_discount_bp'],'7')
        self.assertEqual(d['2026-12-31','52']['coupon_minus_discount_bp'],'23')
        self.assertEqual(d['2022-01-03','4']['coupon_minus_discount_bp'],'0')
        self.assertEqual(d['2025-02-14','6']['coupon_minus_discount_bp'],'')
        self.assertEqual(d['2025-02-18','6']['coupon_minus_discount_bp'],'8')
        self.assertEqual(d['2022-10-18','17']['coupon_minus_discount_bp'],'')
        self.assertEqual(d['2022-10-19','17']['coupon_minus_discount_bp'],'12')
    def test_null_is_not_zero_or_rounded(self):
        self.assertIsNone(m.basis_points(None));self.assertIsNone(m.basis_points(''))
        self.assertEqual(m.basis_points('0.00'),0)
        self.assertEqual(m.basis_points('4.18'),418)
        self.assertIsNone(m.difference(None,0))
        self.assertIsNone(m.difference(0,None))
        self.assertEqual(m.difference(0,0),0)
        with self.assertRaises(ValueError):m.basis_points('0.001')
    def test_js_parity_all_8736(self):
        code="import {dates,maturities,observation} from './docs/assets/treasury-bills.mjs';console.log(JSON.stringify(dates.flatMap(d=>maturities.map(t=>({weeks:t,...observation(d,t)})))))"
        js=json.loads(subprocess.check_output(['node','--input-type=module','-e',code],cwd=ROOT,text=True))
        with (ROOT/'docs/assets/treasury-bill-quotes.csv').open() as f: rows=list(csv.DictReader(f))
        self.assertEqual(len(js),len(rows))
        val=lambda x:int(x) if x else None
        for j,r in zip(js,rows):
            self.assertEqual(j,dict(weeks=int(r['maturity_weeks']),date=r['date'],discount=val(r['bank_discount_bp']),coupon=val(r['coupon_equivalent_bp']),gap=val(r['coupon_minus_discount_bp'])))
