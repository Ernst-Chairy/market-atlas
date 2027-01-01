"""Run from the repository root: python scripts/build_treasury_snapshot.py archive.csv annual2025.csv annual2026.csv"""
import sys
from pathlib import Path
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root))
from market_atlas.curves import extract_daily,write_outputs
write_outputs(extract_daily(*sys.argv[1:]),root)
