"""Build selected reporting-location extract from the already-reviewed SLT vintage."""
import sys
from pathlib import Path
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root))
from market_atlas.tic_geography import extract,write_outputs
write_outputs(extract(sys.argv[1]),root)
