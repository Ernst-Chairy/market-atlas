# Data notes · 数据说明

`data/synthetic_flows.csv` contains five fictional teaching records. This file contains no outside market observations. The synthetic sample is offered under CC0. Each row contains a display name, observation period, actual publication date (blank because synthetic), currency, explicit unit, status, coverage/scope, source, license, and five amounts. Blank amount = unknown; zero = observed or assumed zero, never interchangeable. Positive flow means net subscription/issuance; negative flow means net redemption/outflow. Residual is not imputed to net flow or other changes. All columns must use the same currency, unit and population.

## Further primary sources — not ingested

- [ICI combined flows](https://www.ici.org/research/stats/combined_flows): weekly estimated mutual fund net new cash flow and ETF net issuance; monthly actual figures are a different release product. Check terms and revisions before ingesting.
- [US Treasury TIC FAQ](https://home.treasury.gov/data/treasury-international-capital-tic-system-home-page/frequently-asked-questions-regarding/ticfaq2): monthly holdings, transactions, valuation and other adjustments; distinguish reporting geography and beneficial ownership, and note February 2023 series changes.
- [Japan MOF securities transactions FAQ](https://www.mof.go.jp/english/policy/international_policy/reference/itn_transactions_in_securities/faq_its_english.html): designated major investor reporting differs from BOP coverage; verify sign convention and January 2014 break before comparison.

Each real source requires observed release dates, data version, coverage, currency, unit, measure definitions, licensing/redistribution review and a documented update policy. Do not combine holdings and flows from incompatible populations or periods.

## Fixed income model / 固定收益模型

The Bond Lab is an original, entirely synthetic cash-flow experiment. Inputs are hypothetical face amount, coupon, term, periodic frequency, nominal annual yield and parallel yield shock, not prices fetched from an exchange. Valuation is at a coupon date, no accrued interest, call or credit risk. References: [SEC fixed-income investor bulletin](https://www.investor.gov/introduction-investing/general-resources/news-alerts/alerts-bulletins/investor-bulletins-86), [TreasuryDirect notes/bonds pricing](https://treasurydirect.gov/marketable-securities/understanding-pricing/), [FINRA duration/convexity](https://syndication.finra.org/content/duration-what-interest-rate-hike-could-do-your-bond-portfolio). None of their market data are ingested or republished for that model.


## Historical Treasury curve snapshot / 历史收益率曲线

Source: U.S. Department of the Treasury, [Daily Treasury Par Yield Curve Rates archive](https://home.treasury.gov/interest-rates-data-csv-archive/), [CSV 1990–2024](https://home.treasury.gov/system/files/276/yield-curve-rates-1990-2024.csv). Retrieved December 30, 2026; archive SHA-256: 258a594eb64e9d21d9e8574b0b8580b0a5230dce56bb284ec6aa49a9a260897f. Public U.S. government statistical values only; we publish selected numerical facts (not underlying third-party quotations, proprietary data, logos, or the full archive). Preserve source attribution. No data API subscription or secret.

[Statistics methodology](https://home.treasury.gov/policy-issues/financing-the-government/interest-rate-statistics/) defines nominal constant-maturity Treasury par yields from indicative bid quotations, not actual transactions, zero-coupon rates, bond-specific quotes, or returns. Treasury switched to a monotone convex spline on December 6, 2021. Selection: 2022-01 through 2024-12, one last *published date* per calendar month, no resampling fill. 36 distinct dates, 10 fixed maturities (3M,6M,1Y,2Y,3Y,5Y,7Y,10Y,20Y,30Y). Values in the source are percentages; normalized CSV columns ending _bp are exact integral basis points, e.g. 4.25% = 425. 10Y−2Y and 10Y−3M are yield differences; A−B is not a return. No live feed. The historical snapshot is pinned to December 31, 2024. Check source corrections before creating a new pinned version; never relabel this series as current.

Reproduce the extract: download the official source CSV from the exact link above, then run:

    python scripts/build_treasury_snapshot.py /path/to/yield-curve-rates-1990-2024.csv

The script rejects a changed source hash or unexpected date count/range, ensures selected yields are complete and exactly representable in basis points, and generates docs/assets/treasury-monthly.csv plus the equivalent JavaScript data module. The website displays this fixed extract only. The original entire archive is not included. Compare 2023-06-30 (10Y−2Y −106bp) and 2024-12-31 (+33bp), spread change +139bp. The chart uses a fixed zero-origin percentage axis and log maturity x-axis; the connecting straight lines are visual guides, not the Treasury interpolation curve. The companion spread chart shows the 36 observations on a fixed symmetric bp axis.

## Futures margin experiment / 期货保证金实验

All four settlement paths are original fictional prices. They have no underlying exchange-specific instrument, observation date or live quote. Monetary inputs and balances are integral USD cents; multiplier and contracts are positive integers. Sign is +1 for long, −1 for short. At each daily settlement, equity before additional funding equals prior closing equity plus signed price change times multiplier times contracts. Strictly below maintenance triggers a modeled call to restore total initial margin; at equality no call. Extra cash budget is optional, not an assumed broker credit facility. If insufficient, the model records the unpaid call and stops; it does not simulate liquidation, fees, slippage, intraday settlement, dynamic margin levels or roll. Equity equals cumulative contributed cash plus cumulative P&L even when equity is negative. Four scenarios are cross-checked by independent Python and JS implementations.

Concept references: [CME mark-to-market](https://www.cmegroup.com/education/courses/introduction-to-futures/mark-to-market), [CME contract profit and loss](https://www.cmegroup.com/education/courses/introduction-to-futures/calculating-futures-contract-profit-or-loss), [CME changing margins](https://www.cmegroup.com/education/articles-and-reports/understanding-margin-changes), [CFTC glossary](https://www.cftc.gov/LearnAndProtect/AdvisoriesAndArticles/CFTCGlossary/index.htm). No external prices or proprietary datasets are ingested.

## Equity return experiment / 股票总回报实验

Four fictional paths, each with an opening position and 1–20 subsequent sessions, use USD cents for prices and cash dividends. No real market observations are ingested. Splits use new/old integer terms and are applied before dividends per post-split share. The cash path retains dividend payments without interest; the reinvested path uses closing prices and fractional shares. Price-only return excludes dividends but adjusts share quantities for splits. Python fractions and JavaScript BigInt fractions reconcile all modeled values; visible numeric values are rounded only for presentation.

Actual ex-dividend and payment dates may differ; tax, fees, transaction costs, share rounding, cash interest and restrictions are excluded. Sources: [Investor.gov stock splits](https://www.investor.gov/introduction-investing/investing-basics/glossary/stock-split), [ex-dividend dates](https://www.investor.gov/introduction-investing/investing-basics/glossary/ex-dividend-dates-when-are-you-entitled-stock-and), [FINRA return and rate of return](https://syndication.finra.org/content/key-concepts-return-and-rate-return).
