import csv,importlib.util,unittest,json,subprocess
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('builder',ROOT/'scripts/build_eia_crude.py')
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
class EiaCrudeTests(unittest.TestCase):
    def test_original_hash_coverage_and_reconciliation(self):
        rows=m.load();m.build(True)
        self.assertEqual(len(rows),260)
        self.assertEqual([r[0] for r in rows],m.DATE_LIST)
        for r in rows:self.assertEqual(r[1],r[2]+r[3])
        self.assertEqual(rows[-53],['2025-12-26',836107,422888,413219])
    def test_exact_csv_js_source_values_and_differences(self):
        expected=m.load()
        result=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import {crudeStocks} from './docs/assets/eia-crude-data.mjs';console.log(JSON.stringify(crudeStocks))"],cwd=ROOT,text=True))
        self.assertEqual(result,expected)
        with (m.ASSETS/'eia-crude-weekly.csv').open() as f:csvrows=list(csv.reader(f))[1:]
        self.assertEqual(len(csvrows),260)
        for i,(r,c) in enumerate(zip(expected,csvrows)):
            self.assertEqual([c[0],*[int(x) for x in c[1:4]]],r)
            if i:self.assertEqual([int(x) for x in c[4:7]],[r[j]-expected[i-1][j] for j in (1,2,3)])
            else:self.assertEqual(c[4:7],['']*3)
            if i>=52:
                self.assertEqual(c[7],expected[i-52][0])
                self.assertEqual([int(x) for x in c[8:11]],[r[j]-expected[i-52][j] for j in (1,2,3)])
            else:self.assertEqual(c[7:11],['']*4)
