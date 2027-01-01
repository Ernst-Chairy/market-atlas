# Market Atlas · 市场图谱

*A quiet observatory for the movement of capital.*  
**资金的流向，比价格的喧嚣更值得辨认。**

Market Atlas is an independent research and teaching project within Light-Year. Its first working model separates changes in fund assets from subscriptions, redemptions, valuation and other changes. The flow, bond, futures, equity, options and portfolio experiments are synthetic; the yield-curve and cross-border capital explorers use dated public statistical observations. No prices or account balances are live.

市场图谱是光年数字空间的独立金融研究项目。第一版以基金规模调和为入口，帮助区分资金净流、市场估值与其他变动。资金流、债券定价、期货保证金、股票总回报、期权到期与组合风险实验为原创合成教学样本；历史收益率曲线与跨境资本流来自公开官方统计。均不代表实时行情或真实账户。

- **The Flow Observatory / 资金流观测室** — editable five-variable ledger, signed waterfall, balance test and five worked scenarios.
- **Bond Lab / 债券实验室** — fixed-coupon cash-flow model, exact yield shocks, Macaulay/modified duration, convexity and DV01; interactive curve and full modeled ledger.
- **Historical Yield Curves / 历史收益率曲线** — official U.S. Treasury 2022–2026 daily and month-end observations, comparison, spread history and reproducible data extract.
- **Futures Margin Lab / 期货保证金实验室** — synthetic daily mark-to-market, initial/maintenance margin, funding calls and path-dependent cash demand with exact Python/JS reconciliation.
- **Equity Return Lab / 股票总回报实验室** — split-adjusted price returns, retained cash dividends and fractional reinvestment, with exact rational arithmetic and editable daily ledger.
- **Cross-border Capital Observatory / 跨境资本流观测室** — 45 monthly reconciliations of official Treasury TIC SLT foreign holdings of U.S. long-term securities, February 2023–October 2026; distinguish net transactions, valuation and residual across four security types and the official total.
- **Option Expiration Lab / 期权到期实验室** — separate hypothetical purchased calls and puts, exact premium-adjusted payoff and break-even, interactive curves and ledger.
- **Portfolio Risk Lab / 组合风险实验室** — editable synthetic two-asset covariance model, weight–volatility curve and independent joint-loss stress.
- **Method / 研究方法** — distinguish holdings, transactions, valuation, sample scope and release timing.
- Python reference model, exact decimal arithmetic, CSV schema, repeatable tests; the static browser model uses integer cents.
- Planned: benchmark-relative equity research, fixed-income settlement conventions and further term structures, futures roll mechanics, pre-expiration option valuation, cross-asset portfolio risk, research backtests with costs and out-of-sample validation.

## Reproduce / 复现

Python 3.11+ and Node 20+; no package installation. From this repository:

```sh
python -m unittest discover -s tests -v
python -m market_atlas.flows data/synthetic_flows.csv
node --test tests/*.test.mjs
python -m http.server 8000 --directory docs
```

The local teaching website is `http://localhost:8000/`. The verified public site is https://finance.light-year.space/. See [research roadmap](ROADMAP.md), [data notes](DATA.md) and [security policy](SECURITY.md). The methodology is educational and not a recommendation or performance forecast.

### Language preference / 语言偏好

First visits follow the primary browser language: Chinese for Chinese locales, English otherwise. An explicit switch remembers the language with the same first-party preference as the Light-Year portal and uses local storage if cookies are unavailable. No identifier or reading history is shared.

首次访问按浏览器首选语言显示中文或英文；手动切换在 Light-Year 官方 HTTPS 子域间共享语言偏好，不共享身份或阅读记录。


## Editions / 语言版本

The default routes are native English HTML; Simplified Chinese routes are under `/zh/`. The language switch preserves laboratory calculations and form inputs while updating the URL. Edit the English route’s paired `data-en` / `data-zh` attributes and run `python scripts/editions.py` to regenerate the two editions. The homepage curve is generated from the final observation in the repository’s archived Treasury CSV, never a live quote.
