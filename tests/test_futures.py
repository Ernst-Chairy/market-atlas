import json
import subprocess
import unittest
from market_atlas.futures import simulate

class FuturesTests(unittest.TestCase):
    def test_recovery_differs_from_quiet(self):
        a=simulate([10000,9300,10000]); b=simulate([10000,10100,10000])
        self.assertEqual(a['rows'][1]['before'],130000)
        self.assertEqual(a['added'],70000)
        self.assertEqual(a['equity'],270000)
        self.assertEqual(b['added'],0)
        self.assertEqual(a['total_pnl'],b['total_pnl'])
        self.assertEqual(a['total_pnl'],0)
        self.assertEqual(b['equity'],200000)
    def test_whipsaw(self):
        a=simulate([10000,10500,9000,10000])
        self.assertEqual(a['added'],100000)
        self.assertEqual(a['equity'],300000)
        self.assertTrue(a['completed'])
    def test_floor_equality(self):
        a=simulate([10000,9500])
        self.assertEqual(a['equity'],150000)
        self.assertEqual(a['added'],0)
    def test_stop_when_call_not_met(self):
        a=simulate([10000,9300,10000],cash_limit=30000)
        self.assertFalse(a['completed'])
        self.assertEqual(len(a['rows']),2)
        self.assertEqual(a['rows'][-1]['call'],70000)
        self.assertEqual(a['rows'][-1]['deposit'],0)
        self.assertEqual(a['equity'],130000)
    def test_short(self):
        a=simulate([10000,10700,10000],side='short')
        self.assertEqual(a['added'],70000)
        self.assertEqual(a['total_pnl'],0)
        self.assertEqual(a['equity'],270000)
    def test_validation(self):
        for p in ([],[100],[100,0],[100,1.2],[True,100],[100]*22):
            with self.subTest(p=p), self.assertRaises(ValueError): simulate(p)
        for kwargs in (dict(contracts=0),dict(initial=100,maintenance=101),dict(side='unknown'),dict(cash_limit=-1)):
            with self.subTest(kwargs=kwargs), self.assertRaises(ValueError): simulate([100,101],**kwargs)
    def test_js_parity(self):
        js=subprocess.check_output(['node','--input-type=module','-e',"import {scenarios,simulate} from './docs/assets/futures.mjs'; console.log(JSON.stringify(scenarios.map(({id,...s})=>({id,scenario:s,result:simulate(s)}))));"],text=True)
        for case in json.loads(js):
            self.assertEqual(simulate(**case['scenario']),case['result'])
if __name__=='__main__':unittest.main()
