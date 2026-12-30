import unittest,json,subprocess,math
from market_atlas.portfolio import portfolio

class PortfolioTests(unittest.TestCase):
    def test_balanced(self):
        r=portfolio(60,20,10,-50,-20,-10)
        self.assertEqual(r["variance_num"],112_000_000)
        self.assertEqual(r["stress_num"],-1600)
        self.assertAlmostEqual(r["volatility"],math.sqrt(112))
    def test_bounds(self):
        self.assertEqual(portfolio(50,20,20,-100,-30,-30)["variance_num"],0)
        self.assertEqual(portfolio(50,20,20,-100,-30,-30)["stress_num"],-3000)
        self.assertEqual(portfolio(100,20,10,0,-20,-10)["volatility"],20)
        self.assertEqual(portfolio(0,20,10,0,-20,-10)["volatility"],10)
        self.assertEqual(portfolio(50,0,0,100,0,0)["volatility"],0)
    def test_invalid(self):
        for values in [(-1,20,10,0,0,0),(60,-1,10,0,0,0),(60,20,10,101,0,0),(60,20,10,0,-101,0),(True,20,10,0,0,0),(60.1,20,10,0,0,0)]:
            with self.assertRaises(ValueError): portfolio(*values)
    def test_grid_parity(self):
        vals=[[w,a,b,r,-20,-10] for w in (0,10,50,60,100) for a,b in ((0,0),(20,10),(100,100),(5,70)) for r in (-100,-50,0,50,100)]
        js=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import {portfolio} from './docs/assets/portfolio.mjs'; console.log(JSON.stringify("+json.dumps(vals)+".map(x=>portfolio(...x))))"],text=True))
        for v,j in zip(vals,js):
            p=portfolio(*v); self.assertEqual(p,j)
            self.assertLessEqual(p['volatility'],p['perfect_positive']+1e-10)
            self.assertEqual(p['variance_num'],p['a_num']+p['b_num']+p['cov_num'])
