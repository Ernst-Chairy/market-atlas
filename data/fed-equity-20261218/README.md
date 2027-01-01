# Board of Governors of the Federal Reserve System — Equity Issuance and Retirement
Fixed downloaded source snapshot, official update December 18, 2026.
Project and four direct CSV/dictionary downloads:
https://www.federalreserve.gov/releases/efa/efa-project-equity-issuance-retirement.htm
Methodology: https://www.federalreserve.gov/econres/notes/feds-notes/equity-issuance-and-retirement-by-nonfinancial-corporations-20170616.html
Board web policy: https://www.federalreserve.gov/disclaimer.htm
Only the published Board aggregate (no underlying proprietary vendor microdata) is included.
Source byte SHA-256 is pinned by scripts/build_fed_issuance.py.
Quarterly series in USD billions at quarterly rate, net = gross issuance minus gross retirement; retirement = repurchases and M&A. The source values are rounded to 0.01 billion, with reconciliation tolerance of 0.01. Monthly IPO/SEO in USD billions at monthly rate, selected channels only; do not aggregate into a gross issuance reconciliation. U.S. nonfinancial corporations, excluding equity REITs. No prices, portfolio recommendations, stock return series or causal trading interpretations.
Reproduce from repository root: python scripts/build_fed_issuance.py --check
