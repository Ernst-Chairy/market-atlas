"""Run from the repository root: python scripts/build_treasury_snapshot.py archive.csv"""
import sys
from pathlib import Path
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root))
from market_atlas.curves import extract,write_outputs
write_outputs(extract(sys.argv[1]),root)
