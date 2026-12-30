"""Use reviewed 30 Dec 2026 SLT table 1 snapshot, not an automatically revised feed."""
import sys
from pathlib import Path
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root))
from market_atlas.tic import extract,write_outputs
write_outputs(extract(sys.argv[1]),root)
