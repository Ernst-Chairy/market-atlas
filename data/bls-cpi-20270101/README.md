# CPI-U, fixed BLS public API extract — 2027-01-01 UTC

Original public BLS API responses, unchanged:
- [CUUR0000SA0](https://api.bls.gov/publicAPI/v2/timeseries/data/CUUR0000SA0?startyear=2021&endyear=2026) all items, SHA256 6cb364d2c27cdbaefd7f2c6266df6b4a2a3cf38419f30e0006674f2a1807aecf
- [CUUR0000SA0L1E](https://api.bls.gov/publicAPI/v2/timeseries/data/CUUR0000SA0L1E?startyear=2021&endyear=2026) all items less food and energy, SHA256 e02e70f1ba9600e1b92a196ca1c34ded94a5cddc53c9acd4d0644985a107c22a

Both: CPI-U, U.S. city average, not seasonally adjusted, index 1982–84=100. 71 calendar-month records January 2021–November 2026, 70 numeric index levels and one explicit missing record (October 2025, BLS footnote X: lapse in appropriations). [Series definitions](https://www.bls.gov/cpi/factsheets/cpi-series-ids.htm), [December 10, 2026 release](https://www.bls.gov/news.release/archives/cpi_12102026.htm), [October 2026 twelve-month changes notice](https://www.bls.gov/cpi/notices/2026/12m-changes-202610.htm). December 2026 CPI had not been published at this snapshot. October 2026 index levels exist but twelve-month changes cannot be computed against October 2025. Do not interpolate.

BLS federal government statistical data, attributed to Bureau of Labor Statistics: [website policies](https://www.bls.gov/bls/linksite.htm). Treasury data are reused from the existing frozen, same-date public daily CMT comparison, not fetched again. Monthly last published date in each actual calendar month (not necessarily its last calendar day); retain original integer basis points. YoY = 100 × (current index/same calendar month's prior-year index − 1), rounded to four decimal places for CSV. This is a retrospective observation-month alignment; CPI was released later and cannot be assumed known at the Treasury quote date. Five/ten-year nominal-minus-TIPS par-yield proxy is not same horizon as past twelve-month inflation, not an inflation forecast or a trading signal.

Reproduce: `python scripts/build_cpi.py`, then `python scripts/build_cpi.py --check`. No network needed; the source bytes above and previously archived Treasury comparison are sufficient.
