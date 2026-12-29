# Data notes · 数据说明

`data/synthetic_flows.csv` contains five fictional teaching records. No outside market observations have been downloaded or redistributed. The synthetic sample is offered under CC0. Each row contains a display name, observation period, actual publication date (blank because synthetic), currency, explicit unit, status, coverage/scope, source, license, and five amounts. Blank amount = unknown; zero = observed or assumed zero, never interchangeable. Positive flow means net subscription/issuance; negative flow means net redemption/outflow. Residual is not imputed to net flow or other changes. All columns must use the same currency, unit and population.

## Further primary sources — not ingested

- [ICI combined flows](https://www.ici.org/research/stats/combined_flows): weekly estimated mutual fund net new cash flow and ETF net issuance; monthly actual figures are a different release product. Check terms and revisions before ingesting.
- [US Treasury TIC FAQ](https://home.treasury.gov/data/treasury-international-capital-tic-system-home-page/frequently-asked-questions-regarding/ticfaq2): monthly holdings, transactions, valuation and other adjustments; distinguish reporting geography and beneficial ownership, and note February 2023 series changes.
- [Japan MOF securities transactions FAQ](https://www.mof.go.jp/english/policy/international_policy/reference/itn_transactions_in_securities/faq_its_english.html): designated major investor reporting differs from BOP coverage; verify sign convention and January 2014 break before comparison.

Each real source requires observed release dates, data version, coverage, currency, unit, measure definitions, licensing/redistribution review and a documented update policy. Do not combine holdings and flows from incompatible populations or periods.
