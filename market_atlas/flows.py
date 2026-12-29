"""Reconcile end assets = start assets + flow + valuation + other changes.

Amounts use exact Decimal, denominated in one unit and currency. A residual is
not automatically a net subscription or an other change. Missing observations
remain missing (None) rather than being coerced to zero.
"""
from dataclasses import dataclass, asdict
from decimal import Decimal, InvalidOperation
from typing import Optional
import csv
import json
import argparse
import re
from pathlib import Path

D = Decimal
FIELDS = ('start', 'end', 'flow', 'valuation', 'other')


def amount(value: str) -> Optional[Decimal]:
    if not value.strip():
        return None
    if not re.fullmatch(r'[+-]?\d+(?:\.\d{1,2})?', value.strip(), flags=re.ASCII):
        raise ValueError('invalid decimal format')
    try:
        n = D(value)
    except InvalidOperation as exc:
        raise ValueError(f'invalid amount: {value!r}') from exc
    if not n.is_finite() or n.as_tuple().exponent < -2 or abs(n) > D('1000000000.00'):
        raise ValueError('amount must be finite, <= 1 billion, and at most 2 decimal places')
    return n


@dataclass(frozen=True)
class Record:
    name: str
    period: str
    release: str
    currency: str
    unit: str
    status: str
    scope: str
    source: str
    license: str
    start: Optional[Decimal]
    end: Optional[Decimal]
    flow: Optional[Decimal]
    valuation: Optional[Decimal]
    other: Optional[Decimal]

    def __post_init__(self):
        if any(not getattr(self, field).strip() for field in ('name','period','currency','unit','status','scope','source','license')):
            raise ValueError('metadata required')
        if self.status not in ('synthetic','estimated','actual'):
            raise ValueError('invalid status')
        if self.status != 'synthetic' and not self.release.strip():
            raise ValueError('release date required for non-synthetic observations')
        if any(n is not None and n < 0 for n in (self.start, self.end)):
            raise ValueError('asset values cannot be negative')
        for field in FIELDS:
            n = getattr(self, field)
            if n is not None:
                amount(str(n))


def reconcile(r: Record) -> dict:
    change = None if r.start is None or r.end is None else r.end - r.start
    known = all(getattr(r, key) is not None for key in FIELDS)
    expected = r.start + r.flow + r.valuation + r.other if all(getattr(r,k) is not None for k in ('start','flow','valuation','other')) else None
    residual = r.end - expected if known else None
    return {'change': change, 'expected': expected, 'residual': residual,
            'state': 'missing' if not known else ('balanced' if residual == 0 else 'unreconciled'),
            'flow_direction': 'unknown' if r.flow is None else ('inflow' if r.flow > 0 else 'outflow' if r.flow < 0 else 'flat')}


def records(path: Path):
    with path.open(encoding='utf-8', newline='') as fp:
        for row in csv.DictReader(fp):
            yield Record(**{k: amount(v) if k in FIELDS else v for k, v in row.items()})


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('csv', type=Path)
    args = p.parse_args()
    report = [{**asdict(r), **reconcile(r)} for r in records(args.csv)]
    print(json.dumps(report, default=str, indent=2, ensure_ascii=False))

if __name__ == '__main__':
    main()
