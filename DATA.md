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

Sources: U.S. Department of the Treasury, [Daily Treasury Par Yield Curve Rates archive](https://home.treasury.gov/interest-rates-data-csv-archive/), [CSV 1990–2024](https://home.treasury.gov/system/files/276/yield-curve-rates-1990-2024.csv), [2025 CSV](https://home.treasury.gov/resource-center/data-chart-center/interest-rates/daily-treasury-rates.csv/2025/all?type=daily_treasury_yield_curve&field_tdr_date_value=2025&page&_format=csv), [2026 CSV](https://home.treasury.gov/resource-center/data-chart-center/interest-rates/daily-treasury-rates.csv/2026/all?type=daily_treasury_yield_curve&field_tdr_date_value=2026&page&_format=csv). Retrieved 1 January 2027 UTC; official statistical facts only, attributed to U.S. Treasury. No third-party quotations, proprietary graphics, entire source archive, credentials or API subscription.

Source SHA-256:
- Archive 1990–2024 (8,757 rows): `258a594eb64e9d21d9e8574b0b8580b0a5230dce56bb284ec6aa49a9a260897f`.
- 2025 (249): `cf2fa3da7f160384b63d2ead698532b1d76cd9f789ce4911e2304db85b14e6d5`.
- 2026 (250): `2ca0e9841bcb371989dee08a9734464fbb96f64741e3e222b7c932aadec73ac4`.

[Statistics methodology](https://home.treasury.gov/policy-issues/financing-the-government/interest-rate-statistics/) defines nominal constant-maturity Treasury par yields from indicative bid quotations, not actual transactions, zero-coupon rates, bond-specific quotes or returns. Treasury switched to a monotone convex spline on December 6, 2021. Selection: all 1,248 published dates 2022-01-03 to 2026-12-31; 749 days in 2022–2024 plus 499 in 2025–2026, 12,480 complete values across ten common maturities (3M,6M,1Y,2Y,3Y,5Y,7Y,10Y,20Y,30Y). The original 36 monthly observations remain unchanged; 60 month-end points are the last published date of each month. No resampling, forward-fill, interpolation, or weekend/holiday fabrication. More short maturities exist, but 4M and 1.5M only began in October 2022 and February 2025 respectively; not included in this fixed comparable schema. Source percentages are exact integer basis points (4.25% = 425). The spread is a difference, not an investment return.

Reproduce: download the three exact CSVs from official links above, then run:

    python scripts/build_treasury_snapshot.py /path/to/yield-curve-rates-1990-2024.csv /path/to/2025.csv /path/to/2026.csv
    python scripts/editions.py

The build pins hashes and counts/ranges, verifies exact yields and unique dates, and creates monthly and daily CSV plus equivalent JS modules. The site is a dated archive, not live. Compare 2023-06-30 (10Y−2Y −106bp), 2024-12-31 (+33bp), and 2026-12-31 (+23bp); the default A−B spread change is +129bp. Curves use a common zero-origin scale with log maturity x-axis, straight line guides are not the Treasury interpolation. Spread history switches daily/month-end, on calendar-date x positions and a common symmetric bp scale. Homepage chart is generated from the latest observed month-end with dynamically bounded axes. Check source corrections before reviewing a new pinned version; never silently update a pinned source or relabel it as real-time.

## Futures margin experiment / 期货保证金实验

All four settlement paths are original fictional prices. They have no underlying exchange-specific instrument, observation date or live quote. Monetary inputs and balances are integral USD cents; multiplier and contracts are positive integers. Sign is +1 for long, −1 for short. At each daily settlement, equity before additional funding equals prior closing equity plus signed price change times multiplier times contracts. Strictly below maintenance triggers a modeled call to restore total initial margin; at equality no call. Extra cash budget is optional, not an assumed broker credit facility. If insufficient, the model records the unpaid call and stops; it does not simulate liquidation, fees, slippage, intraday settlement, dynamic margin levels or roll. Equity equals cumulative contributed cash plus cumulative P&L even when equity is negative. Four scenarios are cross-checked by independent Python and JS implementations.

Concept references: [CME mark-to-market](https://www.cmegroup.com/education/courses/introduction-to-futures/mark-to-market), [CME contract profit and loss](https://www.cmegroup.com/education/courses/introduction-to-futures/calculating-futures-contract-profit-or-loss), [CME changing margins](https://www.cmegroup.com/education/articles-and-reports/understanding-margin-changes), [CFTC glossary](https://www.cftc.gov/LearnAndProtect/AdvisoriesAndArticles/CFTCGlossary/index.htm). No external prices or proprietary datasets are ingested.

## Equity return experiment / 股票总回报实验

Four fictional paths, each with an opening position and 1–20 subsequent sessions, use USD cents for prices and cash dividends. No real market observations are ingested. Splits use new/old integer terms and are applied before dividends per post-split share. The cash path retains dividend payments without interest; the reinvested path uses closing prices and fractional shares. Price-only return excludes dividends but adjusts share quantities for splits. Python fractions and JavaScript BigInt fractions reconcile all modeled values; visible numeric values are rounded only for presentation.

Actual ex-dividend and payment dates may differ; tax, fees, transaction costs, share rounding, cash interest and restrictions are excluded. Sources: [Investor.gov stock splits](https://www.investor.gov/introduction-investing/investing-basics/glossary/stock-split), [ex-dividend dates](https://www.investor.gov/introduction-investing/investing-basics/glossary/ex-dividend-dates-when-are-you-entitled-stock-and), [FINRA return and rate of return](https://syndication.finra.org/content/key-concepts-return-and-rate-return).

## Cross-border capital / 跨境资本流

- Publisher: U.S. Department of the Treasury, TIC SLT Table 1 ([raw TSV](https://ticdata.treasury.gov/resource-center/data-chart-center/tic/Documents/slt_table1.txt), [holdings definitions](https://home.treasury.gov/data/treasury-international-capital-tic-system-home-page/tic-forms-instructions/securities-b-portfolio-holdings-of-us-and-foreign-securities), [TIC FAQ](https://home.treasury.gov/data/treasury-international-capital-tic-system-home-page/frequently-asked-questions-regarding/ticfaq2)).
- Retrieved 2026-12-30; the complete file was retrieved again 2027-01-01 and produced an identical SHA-256. The downloaded raw Treasury file SHA-256 is `a03b86f965c8dd3db3ec037bc451806e9a529bcd893c208d21e23a9a01c1589c`. The source is a public U.S. government statistical table; this small factual extract is attributed to Treasury. No proprietary market dataset is copied.
- Snapshot: only Grand Total, code 99996. 46 contiguous end-month holdings observations Jan 2023–Oct 2026; 45 complete transaction months Feb 2023–Oct 2026 have a prior-month baseline. January 2023 net sales and valuation are source n.a. for all five classes, represented as n.a. in CSV and null in JavaScript; they are neither zero nor a selectable transaction month. The preceding 35 published observations remain identical. Units USD million; display in USD billion with three decimals. All five source holdings/transaction/valuation triples retained. Four types reconcile exactly to reported total in this vintage. Do not sum overlapping geographical categories or infer ultimate beneficial ownership from custodial residence.
- Positive net U.S. sales denote foreign net acquisition. Net sales and reported valuation changes cover only foreign residents' holdings of U.S. long-term securities. The change in holdings minus net sales and valuation is a derived residual; not a separate observed transaction. Sources may include changed coverage, reclassification, stock swaps and other unmeasured effects. [April 2024 valuation release](https://home.treasury.gov/news/press-releases/jy2267). Only transaction months from the revised February 2023 reporting regime are included; January is a holdings anchor, not a prior-regime transaction observation. Not all international capital flows, fund subscriptions, short-term Treasury bills, or real-time prices.
- Reproduce: `python scripts/build_tic_snapshot.py slt_table1.txt` with the reviewed raw vintage. The script rejects a changed SHA rather than silently substituting revised data. The compact CSV and JavaScript data are checked against one another; independent models reconcile each asset and interval. If the live Treasury file changes, retain the committed snapshot until a new vintage is deliberately reviewed. Historical releases are available from the [Treasury archives](https://home.treasury.gov/archives-of-tic-monthly-data-releases); the exact October 2026 release archive was not yet listed when this extract was downloaded.

## Portfolio risk experiment / 组合风险实验

Two fictional long-only assets, integer percentage weights, hypothetical annual volatilities (0–100%), correlation in hundredths (−100 to 100), and independent one-off stress returns (−100% to +100%). Variance components are integers in millionths of squared percentage points, with square root rounded only for display. A perfectly negative correlation can cancel modeled volatility; a separate joint-loss shock deliberately tests a failure of that correlation assumption. No actual asset prices, expected returns, VaR, probability, drawdown or investment recommendations. Sources: [SEC Investor.gov asset allocation](https://www.investor.gov/introduction-investing/getting-started/asset-allocation?view=full) and [FINRA diversification and risk tolerance](https://syndication.finra.org/content/know-your-risk-tolerance).

## Option expiration experiment / 期权到期实验

All amounts are fictional USD cents. Underlying price is nonnegative; strike and separate purchased call and put premiums are positive; contract multiplier is an integer from 1 to 1000. No pre-expiration valuation, market data, early exercise, settlement, fees or taxes. Per-unit intrinsic values are max(S−K,0) and max(K−S,0); deduct the initial premium before multiplying by contract units. A put premium above strike implies no nonnegative expiration-price break-even. Sources: [SEC Investor.gov options introduction](https://www.investor.gov/introduction-investing/general-resources/news-alerts/alerts-bulletins/investor-bulletins-63), [OIC long call](https://www.optionseducation.org/strategies/all-strategies/long-call), [OIC long put](https://www.optionseducation.org/strategies/all-strategies/long-put).

### TIC geographic sample (same fixed 30 December 2026 SLT vintage)

Five individual reporting-location rows from SLT Table 1: United Kingdom
(13005), Japan (42609), China, Mainland (41408), Luxembourg (11703) and
Cayman Islands (36137). Source and SHA-256 are identical to the world
aggregate above; no new vintage or source download was used. Each location
has 46 month-end holdings observations (2023-01–2026-10), and 45 complete
transaction/valuation months (2023-02–2026-10). January 2023 transactions
and valuation remain n.a. USD millions. The published total is retained:
Luxembourg's holdings total is USD 1m below the sum of the four classes in
August 2023 and December 2025. This does not justify altering the source.
Location labels are reporting residence/custody, not ultimate beneficial
ownership. The sample is neither exhaustive nor ranked; do not sum its
rows into a world total, or combine totals with their constituent classes.
Rebuild independently with `python scripts/build_tic_geography.py /path/to/slt_table1.txt`.

### Observed inversion runs (same pinned Treasury daily snapshot)

The separately selectable 10Y−2Y, 10Y−3M and 10Y−5Y spread analysis uses
the existing 1,248 daily rows only, with no renewed retrieval. Spreads are
integer basis points (long minus short). A run is a maximal contiguous
sequence of strictly negative **published observations within the chosen
date window**; zeros break runs. Earlier/later unpublished days are not
filled. First/last negative dates and next nonnegative published value are
actual observations, not estimates of the time of a transition. A run
touching the selected first/last observation is flagged respectively as
left/right censored. Minimum ties use the first observed date; longest
ties are all identified. Negative days divided by all selected published
observations includes zero and positive observations in the denominator.
The Python reference implementation is in `market_atlas/curve_episodes.py`;
test parity against the browser implementation from `treasury-daily.csv`.
No recession prediction, forecast, causal identification or trading advice.

### Same-date Treasury real yield and breakeven proxy

- Source: U.S. Department of the Treasury, Daily Treasury Par Real Yield Curve Rates, annual CSV view, retrieved 2027-01-01. Source methodology: [Treasury interest-rate statistics](https://home.treasury.gov/policy-issues/financing-the-government/interest-rate-statistics/). The published data are public U.S. government statistical observations, derived from indicative secondary-market bid quotations, with constant maturities estimated using the monotone convex method during this window. The source is attributed; no proprietary security feed or article is reproduced.
- Original annual CSVs are in `data/treasury-real/`: 2022 (249), 2023 (250), 2024 (250), 2025 (249), 2026 (250) unique published dates. For each year the original source URL is `https://home.treasury.gov/resource-center/data-chart-center/interest-rates/daily-treasury-rates.csv/YYYY/all?type=daily_treasury_real_yield_curve&field_tdr_date_value=YYYY&page&_format=csv`, with YYYY replaced by that year. Official annual table: [2022](https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?field_tdr_date_value=2022&type=daily_treasury_real_yield_curve), [2023](https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?field_tdr_date_value=2023&type=daily_treasury_real_yield_curve), [2024](https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?field_tdr_date_value=2024&type=daily_treasury_real_yield_curve), [2025](https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?field_tdr_date_value=2025&type=daily_treasury_real_yield_curve), [2026](https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?field_tdr_date_value=2026&type=daily_treasury_real_yield_curve).
- Exact original SHA256 values are pinned in `scripts/build_treasury_real.py`. Reproduce with `python scripts/build_treasury_real.py` and verify via `python scripts/build_treasury_real.py --check`. Original nominal CSV and JavaScript arrays are unchanged, with no renewed nominal download. Unique ISO dates match exactly from 2022-01-03 through 2026-12-31 (1,248 dates each); five common maturities 5Y,7Y,10Y,20Y,30Y yield 6,240 complete nominal-real pairs, no missing cells, no unmatched dates in this vintage. Negative real yields are retained. Any missing pair in a generic calculation remains null, never zero. No weekend, holiday or missing-value imputation; strict pinned data guard rejects unexpected source changes.
- All raw yields converted from percentage values to exact integer basis points; subtract the same-date and same-maturity real yield from nominal. The displayed simple breakeven proxy is in percentage points, not realized inflation, a prediction, or a zero-coupon inflation swap: inflation-risk premia, relative liquidity and fitted par-curve effects can affect the comparison. Date A minus date B is a yield change, not a return. The 1,248-row joined CSV explicitly separates nominal, real and proxy columns; chart uses published observation spacing, rather than inserting nonpublication dates. No investment advice.

## Daily U.S. Treasury bill quote conventions (2022–2026)

- Source: [U.S. Treasury Daily Treasury Bill Rates and definitions](https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?field_tdr_date_value=2026&type=daily_treasury_bill_rates), [official daily feed description](https://home.treasury.gov/treasury-daily-interest-rate-xml-feed). The Federal Reserve Bank of New York obtains indicative secondary-market quotations around 3:30 p.m. each business day for the latest auctioned bill in each issuance maturity category. They are not transaction prices, auction yields, or fitted CMT par yields. Source is a publicly released U.S. Treasury government data table, attributed as such; this project adds only analysis and representation, not a claim of Treasury endorsement.
- Raw annual CSV files under `data/treasury-bill`, retrieved January 2, 2027. Official file URL: `https://home.treasury.gov/resource-center/data-chart-center/interest-rates/daily-treasury-rates.csv/YYYY/all?type=daily_treasury_bill_rates&field_tdr_date_value=YYYY&page&_format=csv`. Original annual bytes preserved exactly; date counts 249, 250, 250, 249, 250 in 2022–26. SHA256 and expected headers/year counts are pinned in `scripts/build_treasury_bills.py`. Reproduce without network using `python scripts/build_treasury_bills.py`; `--check` compares both generated public files byte-for-byte.
- Each source percentage is stored as an integer basis-point value (4.18% = 418 bp). `docs/assets/treasury-bill-quotes.csv` is a long table of 1,248 dated rows × seven maturity categories = 8,736 rows, with bank discount, coupon equivalent, and equivalent-minus-discount in bp. 7,757 complete paired quotations; 979 observations were unreported in both columns and remain empty (JS `null`). Five complete categories (4/8/13/26/52 weeks) contain 1,248 pairs each; 17-week has 1,049 starting 2022-10-19; 6-week has 468 starting 2025-02-18. No imputation, date expansion or re-download of existing CMT/TIPS data. No exact execution price inferred from nominal issuance term or rounded yield.
- Bank discount is quoted on face value and a 360-day year, while coupon equivalent expresses investment yield on purchase price and an annual convention of 365/366 days; the latter facilitates comparison with same-maturity semiannual coupon instruments. The [Treasury calculation rules](https://treasurydirect.gov/files/laws-and-regulations/auction-regulations-uoc/auct-reg-gsr-six-dec.pdf#page=7) specify different treatment beyond a half-year; longer bills require appropriate official conversion rules; the study reports both original published values and never applies a short-term approximation to the 52-week bill. The simple difference of rounded quotes is not an investment return. At 2026-12-31, 4-week was 4.18% versus 4.25% (+7 bp); 52-week 4.59% versus 4.82% (+23 bp).
