import csv,unittest,sys
from fractions import Fraction
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
import build_eia_supply
class SupplyTests(unittest.TestCase):
 def test_frozen_reproduction(self):build_eia_supply.build(True)
 def test_independent_all_rows(self):
    def read(path):
        with path.open() as f:return list(csv.DictReader(f))
    source=read(ROOT/'data/eia-supply-20261230/weekly-source.csv')
    output=read(ROOT/'docs/assets/eia-supply-weekly.csv')
    stocks=read(ROOT/'docs/assets/eia-crude-weekly.csv')
    self.assertEqual(len(source),260);self.assertEqual(len(output),260)
    for i,(a,b,s) in enumerate(zip(source,output,stocks)):
        self.assertEqual(a['week_end'],s['week_end'])
        for k in a:self.assertEqual(a[k],b[k])
        self.assertEqual(int(b['partial_gap_kbd']),int(a['production_kbd'])+int(a['net_imports_kbd'])-int(a['refiner_crude_input_kbd']))
        self.assertEqual(b['total_stock_change_kb'],s['weekly_total_change_thousand_barrels'])
        for k in ('production_kbd','net_imports_kbd','refiner_input_kbd','utilization_tenth_pct'):
            raw='refiner_crude_input_kbd' if k=='refiner_input_kbd' else k
            if i<3:self.assertEqual(b['avg4_'+k],'')
            else:self.assertEqual(Fraction(b['avg4_'+k]),sum(Fraction(r[raw]) for r in source[i-3:i+1])/4)
    self.assertEqual(output[-1]['partial_gap_kbd'],'-945');self.assertEqual(output[-1]['total_stock_change_kb'],'1254')
    self.assertEqual(output[-1]['avg4_utilization_tenth_pct'],'975.25')
