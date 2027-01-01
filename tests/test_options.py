import unittest
import json
import subprocess
from market_atlas.options import options

class OptionsTests(unittest.TestCase):
    def test_expiration(self):
        for spot,call,put in [(0,-60000,960000),(9000,-60000,60000),(9600,-60000,0),(10000,-60000,-40000),(10400,-20000,-40000),(10600,0,-40000),(12000,140000,-40000)]:
            p=options(spot,10000,600,400,100)
            self.assertEqual((p["call_net"],p["put_net"]),(call,put))
            self.assertEqual((p["call_break_even"],p["put_break_even"]),(10600,9600))
    def test_boundary(self):
        self.assertIsNone(options(0,10,1,11,100)["put_break_even"])
        self.assertEqual(options(0,10,1,10,100)["put_break_even"],0)
        self.assertEqual(options(0,10,1,10,100)["put_net"],0)
        for vals in [(0,0,1,1,1),(-1,1,1,1,1),(0,1,0,1,1),(0,1,1,1,0),(0,1,1,1,1001),(0,1,1,1,True),(0,1.2,1,1,1),(1000001,1,1,1,1)]:
            with self.assertRaises(ValueError):options(*vals)
    def test_parity(self):
        rows=[[s,k,c,p,m] for s in [0,1,9099,10000,999999] for k,c,p,m in [(10000,600,400,100),(100,1,101,1),(100,1,100,1000),(1000000,1000000,1000000,1000)]]
        script="import {options} from './docs/assets/options.mjs';const rows="+json.dumps(rows)+";console.log(JSON.stringify(rows.map(x=>options(...x))))"
        actual=json.loads(subprocess.check_output(['node','--input-type=module','-e',script],text=True))
        self.assertEqual(actual,[options(*row) for row in rows])
