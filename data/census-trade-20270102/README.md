# U.S. Census Bureau / BEA — International Trade in Goods and Services
Official table: https://www.census.gov/foreign-trade/statistics/historical/seas.html
Workbook: https://www.census.gov/foreign-trade/statistics/historical/exhibit_history.xlsx
October 2026 release (December 8): https://www.bea.gov/news/2026/us-international-trade-goods-and-services-october-2026
November release expected January 7: https://www.census.gov/economic-indicators/calendar-listview.html
Retrieved 2027-01-02 UTC; original workbook SHA-256 f181a5543ad2a448aa4e5d5176d408a02e5e59633151263d965fe136c8f5fde6.
Source sheet exhibit_history; nine published values per period, USD millions, nominal seasonally adjusted goods on BOP basis and services. November and December 2026 are unpublished, represented by explicit blank key rows. Annual totals are the published rows, not monthly sums, and 2026 covers January–October only. Rounding differences of ±1 million between components and ±3 million between yearly and monthly totals are retained. No market/financial-asset flows, GDP, returns or forecasts.
Reproduction: use Python with openpyxl only for raw workbook extraction: `python scripts/build_census_trade.py --official-xlsx <official-workbook>`; normal generation/check requires only standard library. Monthly and annual CSV preserve the source integers exactly.
