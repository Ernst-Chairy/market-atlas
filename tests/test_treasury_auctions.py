import csv,importlib.util,unittest,json,subprocess,collections
from pathlib import Path
from decimal import Decimal
ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('builder',ROOT/'scripts/build_treasury_auctions.py')
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
class TreasuryAuctionTests(unittest.TestCase):
    def test_exact_original_sources_and_awards(self):
        rows=m.load();m.build(True)
        self.assertEqual(len(rows),178)
        self.assertEqual(collections.Counter(r['original'] for r in rows),{'2-Year':59,'5-Year':59,'10-Year':60})
        self.assertEqual(sum(r['special'] for r in rows),1)
        self.assertEqual(sum(r['insidePublished'] is None for r in rows),170)
        for r in rows:
            self.assertEqual(r['competitive'],r['dealer']+r['direct']+r['indirect'])
            self.assertEqual(r['grand'],r['insideDerived']+r['soma'])
            if r['insidePublished'] is not None:self.assertEqual(r['insidePublished'],r['insideDerived'])
    def test_complete_csv_js_parity(self):
        expected=m.load()
        result=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import {noteAuctions} from './docs/assets/treasury-auctions-data.mjs';console.log(JSON.stringify(noteAuctions))"],cwd=ROOT,text=True))
        self.assertEqual(result,expected)
        with (m.ASSETS/'treasury-note-auctions.csv').open() as f:rows=list(csv.reader(f))[1:]
        self.assertEqual(len(rows),178)
        for r,c in zip(result,rows):
            self.assertEqual(c[:7],[r[k] for k in ('date','recordDate','issue','maturity','cusip','original','remaining')])
            self.assertEqual(c[7:10],['Yes' if r['reopening'] else 'No','Yes' if r['special'] else 'No',r['pdf']])
            self.assertEqual(Decimal(c[10])*1000,r['highYield']);self.assertEqual(Decimal(c[11])*100,r['cover'])
            self.assertEqual([int(v) if v else None for v in c[12:29]],[r[k] for k in m.AMOUNTS])
            self.assertEqual(int(c[29]),r['insideDerived'])
            for k,v in zip(('dealer','direct','indirect'),c[30:33]):
                self.assertLessEqual(abs(Decimal(v)-Decimal(r[k])*100/r['competitive']),Decimal('0.000000005'))
