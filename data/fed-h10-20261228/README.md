# Federal Reserve Board H.10 — nominal broad dollar index
Observation source: https://www.federalreserve.gov/releases/h10/summary/jrxwtfb_nb.htm
Official release date: 2026-12-28. Source HTML fingerprint SHA-256 ee72c5b70bbd23cbf55d102ac735285ddec4232157508854ce599127917e17fe (901286 bytes). The repository contains only the source table's public statistical facts from 2022 onwards, including explicit empty ND rows, not a copy of the web page. Original raw HTML is retained in the owner's evidence archive.
Board H.10 June 2019 rebasing and methodology: https://www.federalreserve.gov/releases/h10/h10_technical_qa.htm
Board corrections December 8, 2026: https://www.federalreserve.gov/feeds/datadownload.html (affected November data and DDP files corrected; this snapshot is later).
Board reuse policy: https://www.federalreserve.gov/disclaimer.htm
Broad nominal index (January 2006 average = 100); higher means stronger USD. Not a tradable portfolio. Treasury daily CMT input is the existing pinned Treasury CSV, through 2026-12-31 (rates in basis points).
1300 Fed weekday rows, 54 ND, 1246 valid; 1248 Treasury observations. Three valid Fed dates have no Treasury observation; one Treasury date is ND in the Fed source and four Treasury dates fall after the H.10 snapshot coverage. Intersection 1243 levels, 1242 successive common-date changes. Missing dates not filled, no assumed daily frequency or annualization. Dollar change = (index_t/index_previous - 1)×100; rate change = current bp minus previous bp. Exact source levels and interval lengths retained; CSV percentages rounded to ten decimals.
Reproduce: python scripts/build_dollar_rates.py --check
Verify original source: python scripts/build_dollar_rates.py --source-html <exact archived HTML> --check
