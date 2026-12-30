import json, subprocess, unittest
from fractions import Fraction
from market_atlas.equities import compare

def row(price,dividend=0,split_new=1,split_old=1):
    return dict(price=price,dividend=dividend,split_new=split_new,split_old=split_old)

class EquitiesTests(unittest.TestCase):
    def test_split_dividend(self):
        result=compare([row(10000),row(9800,200),row(4900,0,2,1),row(5200,50)])
        end=result["rows"][-1]
        self.assertEqual(end["price_return"],"1/25")
        self.assertEqual(end["cash_return"],"7/100")
        self.assertEqual(end["reinvest_return"],"1/14")
        self.assertEqual(end["cash_value"],"107000")
        self.assertEqual(end["reinvest_value"],"750000/7")
        self.assertEqual(result["rows"][2]["shares"],"20")
        self.assertEqual(result["rows"][1]["price_value"],result["rows"][2]["price_value"])
    def test_falling(self):
        end=compare([row(10000),row(9000,1000),row(4500)])["rows"][-1]
        self.assertEqual((end["price_return"],end["cash_return"],end["reinvest_return"]),("-11/20","-9/20","-1/2"))
    def test_reverse_split(self):
        result=compare([row(2000),row(6000,0,1,3),row(6300,300)],12)
        self.assertEqual(result["rows"][1]["price_value"],result["opening"])
        self.assertEqual(result["rows"][-1]["cash_return"],"1/10")
        self.assertEqual(result["rows"][-1]["reinvest_return"],"1/10")
    def test_same_day_after_split(self):
        end=compare([row(10000),row(6500,150,3,2)],6)["rows"][-1]
        self.assertEqual(end["cash"],"1350")
        self.assertEqual(end["cash_value"],"59850")
        self.assertEqual(end["reinvest_return"],"-1/400")
    def test_invalid(self):
        for rows in ([row(100)],[row(100),row(0)],[row(100),row(100,-1)],[row(100,1),row(100)],[row(100),row(100,0,0,1)],[row(100),{"price":100}],[row(100),row(True)]):
            with self.assertRaises(ValueError):compare(rows)
    def test_js_parity(self):
        js=subprocess.check_output(["node","--input-type=module","-e","import {scenarios,compare} from './docs/assets/equities.mjs'; console.log(JSON.stringify(scenarios.map(({id,...s})=>({id,scenario:s,result:compare(s)}))));"],text=True)
        for case in json.loads(js):
            self.assertEqual(compare(**case["scenario"]),case["result"])

if __name__=="__main__":unittest.main()
