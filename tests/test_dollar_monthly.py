"""Source hash, data/JS parity, fixed period, and native research links."""
import csv,hashlib,importlib.util,json,subprocess,unittest,re
from decimal import Decimal
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('dollar_monthly_builder',ROOT/'scripts/build_dollar_monthly.py')
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
class MonthlyDollarTests(unittest.TestCase):
    def test_exact_source_and_module(self):
        m.build(True)
        rows=m.load()
        self.assertEqual(len(m.MONTHS),251)
        self.assertEqual(sum(len(r)-1 for r in rows),1506)
        self.assertEqual(hashlib.sha256(m.SOURCE.read_bytes()).hexdigest(),m.CSV_SHA)
        js=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import {observations} from './docs/assets/dollar-monthly.mjs';console.log(JSON.stringify(observations));"],cwd=ROOT,text=True))
        self.assertEqual(js,rows)
        self.assertEqual((ROOT/'docs/assets/fed-h10-monthly-indices.csv').read_bytes(),m.SOURCE.read_bytes())
    def test_percent_change_from_decimal_source(self):
        rows=m.load();a=next(r for r in rows if r[0]=='2021-12');b=rows[-1]
        changes=[str(((Decimal(b[i])/Decimal(a[i])-1)*100).quantize(Decimal('0.01'))) for i in range(1,7)]
        self.assertEqual(changes,['6.04','7.16','5.03','6.32','7.81','4.90'])
        changes=[str(((Decimal(b[i])/Decimal(rows[0][i])-1)*100).quantize(Decimal('0.01'))) for i in range(1,7)]
        self.assertEqual(changes,['22.80','15.87','31.60','17.48','29.11','6.91'])
    def test_native_research_and_asset_versions(self):
        assets=ROOT/'docs/assets'
        for prefix in ('','zh/'):
            doc=(ROOT/'docs'/prefix/'cross-border/index.html').read_text()
            self.assertEqual(doc.count('id="dollar-monthly-study"'),1)
            self.assertEqual(doc.count('href="#dollar-monthly-study"'),1)
            self.assertIn('data-chapter-end="dollar-monthly-study"',doc)
            self.assertIn('href="../portfolio/#dollar-risk-study"',doc)
            self.assertIn('href="/assets/fed-h10-monthly-indices.csv" download',doc)
            for stem in ('dollar-monthly.css','dollar-monthly-ui.mjs'):
                digest=hashlib.sha256((assets/stem).read_bytes()).hexdigest()[:12]
                self.assertIn('/assets/'+stem+'?v='+digest,doc)
            for _,stem,_,_ in m.SERIES:self.assertIn('/'+stem+'.htm',doc)
            self.assertIn('2026-12-08',doc);self.assertIn('2026-11',doc)
            self.assertIn(m.CSV_SHA,doc)
        for owner,dep in [('dollar-monthly-ui.mjs','dollar-monthly.mjs'),('dollar-monthly.mjs','dollar-monthly-data.mjs')]:
            digest=hashlib.sha256((assets/dep).read_bytes()).hexdigest()[:12]
            self.assertIn(dep+'?v='+digest,(assets/owner).read_text())
