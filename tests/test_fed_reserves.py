import csv,importlib.util,unittest,json,subprocess,collections
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('builder',ROOT/'scripts/build_fed_reserves.py')
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
class FedReserveTests(unittest.TestCase):
    def test_original_hashes_ranges_and_rounding(self):
        rows=m.load();m.build(True)
        self.assertEqual(len(rows),261)
        self.assertEqual(rows[-1],m.LATEST)
        self.assertEqual(collections.Counter(r[1]-r[2]-r[3] for r in rows),{0:201,1:32,-1:28})
        self.assertEqual(min(r[2]-sum(r[4:]) for r in rows),-2810)
    def test_all_source_cells_csv_and_js(self):
        expected=m.load()
        rows=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import {weeklyReserves} from './docs/assets/fed-reserves-data.mjs';console.log(JSON.stringify(weeklyReserves))"],cwd=ROOT,text=True))
        self.assertEqual(rows,expected)
        with (m.ASSETS/'fed-reserves-weekly.csv').open() as f:data=list(csv.reader(f))[1:]
        self.assertEqual(len(data),261)
        for r,a in zip(rows,data):
            self.assertEqual([a[0],*[int(x) for x in a[1:]]],[*r,r[2]-sum(r[4:]),r[1]-r[2]-r[3]])
