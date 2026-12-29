import unittest
from decimal import Decimal
from pathlib import Path
from dataclasses import replace
from market_atlas.flows import amount, reconcile, records

class FlowTests(unittest.TestCase):
    def setUp(self):
        self.rows=list(records(Path('data/synthetic_flows.csv')))
    def test_rising_aum_outflow(self):
        a=reconcile(self.rows[0]);self.assertEqual(a['change'],Decimal('5'));self.assertEqual(a['flow_direction'],'outflow');self.assertEqual(a['state'],'balanced')
    def test_falling_aum_inflow(self):
        a=reconcile(self.rows[1]);self.assertEqual(a['flow_direction'],'inflow');self.assertEqual(a['change'],Decimal('-4'))
    def test_residual(self):
        a=reconcile(self.rows[2]);self.assertEqual(a['residual'],Decimal('1'));self.assertEqual(a['state'],'unreconciled')
    def test_missing_not_zero(self):
        a=reconcile(self.rows[3]);self.assertIsNone(a['residual']);self.assertIsNone(a['expected']);self.assertEqual(a['state'],'missing')
    def test_other(self):
        a=reconcile(self.rows[4]);self.assertEqual(a['expected'],Decimal('107'))
    def test_exact_decimal(self):
        r=replace(self.rows[0],start=Decimal('0.10'),end=Decimal('0.30'),valuation=Decimal('0.10'),flow=Decimal('0.10'));self.assertEqual(reconcile(r)['residual'],0)
    def test_validation(self):
        for n in ('NaN','Infinity','0.002','1000000001','abc','1e2','1,000','.2'):
            with self.subTest(n=n),self.assertRaises(ValueError):amount(n)
        with self.assertRaises(ValueError):replace(self.rows[0],start=Decimal('-1'))
        with self.assertRaises(ValueError):replace(self.rows[0],status='actual')
    def test_no_flow_observation(self):
        a=reconcile(replace(self.rows[0],flow=None));self.assertEqual(a['flow_direction'],'unknown');self.assertIsNone(a['residual'])

if __name__=='__main__':unittest.main()
