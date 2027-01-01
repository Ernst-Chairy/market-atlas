# Federal Reserve H.4.1 — reserve balance identity
Board of Governors of the Federal Reserve System, statistical release H.4.1 Table 1, published 2026-12-31. Dated release: https://www.federalreserve.gov/releases/h41/20261231/
Original release HTML independently downloaded, 679927 bytes, SHA-256 154fa03f26b78978b79ec020e7940d31b08290308ac654775eec1fed4e5ad79f. The original page is in the owner's evidence archive, not in the public repository. The Wednesday Dec 30 column (not the weekly-average column) matches all six FRED series exactly.
Six original FRED graph CSVs, exact bytes, source Board of Governors, retrieved via FRED, Federal Reserve Bank of St. Louis. Each is USD millions, not seasonally adjusted, weekly as of Wednesday. Public Domain: Citation Requested; see the series notes and Board policy https://www.federalreserve.gov/disclaimer.htm .
- WTFSRFL: total supplying reserve funds, https://fred.stlouisfed.org/series/WTFSRFL
- WTFORBAFL: all absorbing factors excluding reserves, https://fred.stlouisfed.org/series/WTFORBAFL
- WRBWFRBL: reserve balances, https://fred.stlouisfed.org/series/WRBWFRBL
- WCICL: currency in circulation (Table 1), https://fred.stlouisfed.org/series/WCICL
- WDTGAL: U.S. Treasury General Account, https://fred.stlouisfed.org/series/WDTGAL
- WLRRAL: total reverse repurchases (all counterparty categories), https://fred.stlouisfed.org/series/WLRRAL
Original URLs use https://fred.stlouisfed.org/graph/fredgraph.csv?id=SERIES&cosd=2022-01-01&coed=2026-12-31 . All exact source hashes pinned in builder.
261 complete common Wednesday levels (2022-01-05 to 2026-12-30); no missing records. No weekly averages. The published rounding residual e=S-A-R is between -1 and +1 million (201 zero, 32 +1, 28 -1). Other absorbing factors O=A-C-TGA-RRP are a signed derived remainder, not a separately published series; they include other components and accounting/rounding effects, and may be negative. Exact signed bridge: ΔR=ΔS−ΔC−ΔTGA−ΔRRP−ΔO−Δe. Neither the stock balances nor their changes establish actual transactions, investor capital flows, market liquidity, monetary-policy effects or a stock-price forecast.
Raw historical records may be revised; this is a frozen retrieved snapshot. To reproduce: python scripts/build_fed_reserves.py --check; verify the exact official source HTML via --official-html <archived file>.
