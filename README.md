# Market Atlas · 市场图谱

*A quiet observatory for the movement of capital.*  
**资金的流向，比价格的喧嚣更值得辨认。**

Market Atlas is an independent research and teaching project within Light-Year. Its first working model separates changes in fund assets from subscriptions, redemptions, valuation and other changes. All examples are invented for learning; no prices or account balances are live.

市场图谱是光年数字空间的独立金融研究项目。第一版以基金规模调和为入口，帮助区分资金净流、市场估值与其他变动。所有示例均为原创合成教学样本，不代表实时行情或真实账户。

- **The Flow Observatory / 资金流观测室** — editable five-variable ledger, signed waterfall, balance test and five worked scenarios.
- **Bond Lab / 债券实验室** — fixed-coupon cash-flow model, exact yield shocks, Macaulay/modified duration, convexity and DV01; interactive curve and full modeled ledger.
- **Method / 研究方法** — distinguish holdings, transactions, valuation, sample scope and release timing.
- Python reference model, exact decimal arithmetic, CSV schema, repeatable tests; the static browser model uses integer cents.
- Planned: equity returns, fixed-income term structures and settlement conventions, futures/roll mechanics, option payoffs, cross-asset portfolio risk, research backtests with costs and out-of-sample validation.

## Reproduce / 复现

Python 3.11+ and Node 20+; no package installation. From this repository:

```sh
python -m unittest discover -s tests -v
python -m market_atlas.flows data/synthetic_flows.csv
node --test tests/*.test.mjs
python -m http.server 8000 --directory docs
```

The local teaching website is `http://localhost:8000/`. The verified public site is https://finance.light-year.space/. See [research roadmap](ROADMAP.md), [data notes](DATA.md) and [security policy](SECURITY.md). The methodology is educational and not a recommendation or performance forecast.
