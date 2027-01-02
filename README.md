# Market Atlas · 市场图谱

*A quiet observatory for the movement of capital.*  
**资金的流向，比价格的喧嚣更值得辨认。**

Market Atlas is an independent research and teaching project within Light-Year. It combines six original synthetic calculation labs with dated official historical research; the two modes are explicitly separate. No prices or account balances are live, and no study forecasts prices, trading returns or personal investment performance.

市场图谱是光年数字空间的独立金融研究项目，包含六个原创合成计算实验与独立的官方历史数据研究。两种模式明确区分：合成例题不冒充真实交易，真实统计标注来源、覆盖范围、单位与版本。没有实时行情、真实账户余额或投资预测。

### Published research / 已接入真实研究

The [bilingual evidence index](https://finance.light-year.space/methodology/#evidence-index) ( [中文](https://finance.light-year.space/zh/methodology/#evidence-index) ) lists observation dates, source vintage, frequency, units, limitations, study links and twenty-three CSV downloads. Search the catalogue locally by bilingual study name, source or filename; filters do not contact a server or save the query. See [data notes](DATA.md) and source-specific directories for reproducibility.

- **Treasury and co-movement / 利率与共同波动** — nominal CMT and observed inversions (1,248 days, 60 month-ends), same-date TIPS real/nominal breakeven proxy, CPI-U trailing inflation vs monthly 5/10Y compensation (60 Treasury months, 57 computable YoY), 58 monthly CPS labor observations, 7,757 valid Treasury bill quote pairs, 178 completed 2Y/5Y/10Y-original nominal Treasury note auctions and 1,242 paired dollar-index/yield changes (Fed H.10 and Treasury).
- **Capital accounts / 资本账户** — TIC worldwide aggregate (46 holdings months, 45 comparable transaction months) and five reporting places; Japan MOF designated-investor securities transactions (259 weeks, two independent directions); Fed ETF sector stocks and transactions (59 quarters); U.S. nonfinancial equity issuance/retirement (120 quarters and 393 monthly IPO/SEO observations); H.4.1 Wednesday reserve accounting bridge (261 weeks); Treasury debt balances (1,251 dates) and interest expense (71 months, 2,698 source category rows, monthly and fiscal-YTD), and Census/BEA goods and services trade (70 published months, six reported annual rows; 2026 is partial).
- **Commodity research / 商品研究** — CFTC disaggregated futures-only positioning (3 markets × 262 report dates); EIA U.S. crude stocks (260 Fridays, commercial and SPR) and supply/refinery activity (1,040 reported values, 260 weeks).

All figures come from fixed official historical extracts, not a live feed. Treasury quote conventions, TIC reporting locations, CFTC contract counts, Fed stocks and transaction frequencies, EIA survey estimates and derived comparisons are not interchangeable.

### Synthetic teaching labs / 合成教学实验

- **Fund flows / 基金资金流** — editable five-variable ledger, signed waterfall, balance test and five fictional scenarios.
- **Bond pricing / 债券定价** — hypothetical fixed-coupon cash flow, exact yield shocks, duration, convexity and DV01.
- **Futures margin / 期货保证金** — synthetic mark-to-market, maintenance margin and cash-demand paths.
- **Equity total return / 股票总回报** — fictional price/dividend/split paths with exact rational arithmetic.
- **Option expiration / 期权到期** — hypothetical purchased calls/puts, premium-adjusted payoff and break-even.
- **Portfolio risk / 组合风险** — synthetic two-asset covariance, weight–volatility curve and independent joint-loss stress.

- **Method / 研究方法** — seven questions, a reconciliation example, published evidence catalogue, and explicitly un-ingested ICI source.
- Python reference models, exact arithmetic where applicable, CSV schemas, pinned historical builds and repeatable tests.
- Planned: benchmark-relative equity research, fixed-income settlement conventions and further term structures, futures roll mechanics, pre-expiration option valuation, cross-asset portfolio risk, research backtests with costs and out-of-sample validation.

## Reproduce / 复现

Python 3.11+ and Node 20+; no package installation. From this repository:

```sh
python -m unittest discover -s tests -v
python -m market_atlas.flows data/synthetic_flows.csv
node --test tests/*.test.mjs
python scripts/build_evidence_index.py --check
python scripts/editions.py --check
python -m http.server 8000 --directory docs
```

The local teaching website is `http://localhost:8000/`. The verified public site is https://finance.light-year.space/. See [research roadmap](ROADMAP.md), [data notes](DATA.md) and [security policy](SECURITY.md). The methodology is educational and not a recommendation or performance forecast.

### Language preference / 语言偏好

English is the native default at unprefixed routes, and Simplified Chinese uses explicit `/zh/` routes. A language switch writes the corresponding native URL without losing current laboratory state; official Light-Year HTTPS sites remember the explicit language preference. Direct URL language takes precedence. No identity or reading history is shared.

默认原生英文，简体中文使用明确的 `/zh/` 路由。切换语言保留当前实验状态，并更新URL；Light-Year官方HTTPS子域共享主动语言偏好，但直接指定语言的URL优先。无身份或阅读历史共享。


## Editions / 语言版本

The default routes are native English HTML; Simplified Chinese routes are under `/zh/`. The language switch preserves laboratory calculations and form inputs while updating the URL. Edit the English route’s paired `data-en` / `data-zh` attributes; if changing the evidence catalogue, first update and run `python scripts/build_evidence_index.py`. Run `python scripts/editions.py` to regenerate the two editions. The homepage curve is generated from the final observation in the repository’s archived Treasury CSV, never a live quote.
