import csv,unittest,sys
from decimal import Decimal
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
import build_treasury_debt as b
class DebtTests(unittest.TestCase):
 def test_pinned_reproduction(self):b.build(True)
 def test_daily_exact_and_month_boundaries(self):
    with (ROOT/'docs/assets/treasury-debt-daily.csv').open() as f:rows=list(csv.DictReader(f))
    self.assertEqual(len(rows),1251)
    for r in rows:self.assertEqual(Decimal(r[b.FIELDS[1]])+Decimal(r[b.FIELDS[2]]),Decimal(r[b.FIELDS[3]]))
    months={r['record_date'][:7]:r for r in rows}
    self.assertEqual(len(months),60)
    self.assertEqual(months['2026-12']['record_date'],'2026-12-30')
    self.assertEqual(Decimal(months['2026-12'][b.FIELDS[3]])-Decimal(months['2026-11'][b.FIELDS[3]]),Decimal('-3912965605.98'))
    self.assertEqual(Decimal(months['2026-12'][b.FIELDS[3]])-Decimal(months['2022-01'][b.FIELDS[3]]),Decimal('10889744902682.81'))
