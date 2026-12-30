import json
import math
import subprocess
import unittest
from market_atlas.bonds import value_bond

class BondTests(unittest.TestCase):
    def test_analytic_zero_coupon(self):
        r=value_bond(1000,0,10,2,4,100)
        self.assertAlmostEqual(r["price"],1000/(1.02**20))
        self.assertAlmostEqual(r["macaulay"],10)
        self.assertAlmostEqual(r["modified"],10/1.02)
        self.assertAlmostEqual(r["convexity"],20*21/(4*1.02**2))
    def test_par_and_shock(self):
        r=value_bond(1000,4,5,2,4,100)
        self.assertAlmostEqual(r["price"],1000)
        self.assertAlmostEqual(r["shocked"],956.2396803451461)
        self.assertLess(abs(r["exact"]-r["quadratic"]),abs(r["exact"]-r["linear"]))
    def test_bounded_and_zero_yield(self):
        self.assertAlmostEqual(value_bond(1000,4,1,1,0,0)["price"],1040)
        for args in [(0,4,5,2,4,100),(1000,4,0,2,4,100),(1000,4,5,3,4,100),(1000,4,5,2,math.nan,100),(1000,4,5,2,4,301)]:
            with self.subTest(args=args):
                with self.assertRaises(ValueError):value_bond(*args)
    def test_python_js_model_parity(self):
        scenarios=[(1000,4,5,2,4,100),(1000,4,10,2,4,-300),(1000,0,10,2,0,0),
                   (1000,0,5,1,-1,-300),(1000000,20,30,2,-2,-300),(250,7.25,1,1,20,300)]
        js_cases=[dict(zip(("face","coupon","years","frequency","yieldPct","shockBps"),x)) for x in scenarios]
        code="import {priceBond} from './docs/assets/bonds.mjs';console.log(JSON.stringify("+json.dumps(js_cases)+".map(priceBond)));"
        results=json.loads(subprocess.check_output(["node","--input-type=module","-e",code],text=True))
        for inputs,js in zip(scenarios,results):
            py=value_bond(*inputs)
            for k,v in py.items():
                self.assertTrue(math.isclose(v,js[k],rel_tol=1e-11,abs_tol=1e-9),(inputs,k,v,js[k]))
if __name__=="__main__":unittest.main()
