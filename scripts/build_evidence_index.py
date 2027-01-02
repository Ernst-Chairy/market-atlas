"""Build the method room's curated provenance index against actual pinned CSVs.

Bilingual explanatory text is reviewed, not inferred. The checks deliberately
reject mismatched scope/counts so a refreshed source cannot silently leave its
catalogue stale. Run this before scripts/editions.py when changing the index.
"""
import argparse,csv,html,re,hashlib
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
DOCS=ROOT/'docs'
PAGE=DOCS/'methodology/index.html'
BEGIN='<!-- BEGIN EVIDENCE INDEX -->';END='<!-- END EVIDENCE INDEX -->'
GROUPS=[
('rates','利率与共同波动','Rates and co-movement','期限、报价口径与跨变量关系。','Maturities, quotation conventions and cross-variable relationships.'),
('capital','资本账户与余额','Capital accounts and balances','交易、估值与余额的统计边界。','Statistical boundaries of positions, transactions and valuations.'),
('commodity','商品与金融合约','Commodities and financial contracts','实际实体库存与期货合约持仓是不同指标。','Physical stocks and financial futures positions are different measures.')]
# Individual rows intentionally retain original source units, frequencies,
# release dates versus observation dates, and the relevant research link.
RECORDS=[
dict(key='treasury-nominal',group='rates',title=('名义国债收益率与倒挂','Nominal Treasury yields and inversion'),target='../curves/#inversion-study',
period=('2022-01-03 至 2026-12-31 · 1,248 个公布日期 / 60 个月末 · 10 个共同期限','2022-01-03 to 2026-12-31 · 1,248 published dates / 60 month-ends · 10 common tenors'),
measure=('美国财政部名义恒定到期平价收益率；CSV 为基点。倒挂按连续公布观测计数，不填周末假日，也不是实际成交或衰退预测。','U.S. Treasury nominal constant-maturity par yields; CSV in bp. Inversions count consecutive published observations, not filled calendar days, executed trades or recession predictions.'),
sources=[('财政部利率统计','Treasury interest-rate statistics','https://home.treasury.gov/policy-issues/financing-the-government/interest-rate-statistics/')],
files=[('treasury-daily.csv','日度 CSV','Daily CSV',1248,'date','2022-01-03','2026-12-31'),('treasury-monthly.csv','月末 CSV','Month-end CSV',60,'date','2022-01-31','2026-12-31')]),
dict(key='treasury-real',group='rates',title=('实际收益率与隐含通胀差','Real yields and inflation compensation'),target='../curves/#real-yield-study',
period=('2022-01-03 至 2026-12-31 · 1,248 日 / 5 期限 · 6,240 个完整同日配对','2022-01-03 to 2026-12-31 · 1,248 dates / 5 tenors · 6,240 complete same-date pairs'),
measure=('财政部名义与TIPS实际平价收益率，原值以基点计；名义减实际只是简单盈亏平衡通胀代理，包含溢价等影响，并非实际通胀预测。','Treasury nominal and TIPS real par yields, original values in bp; nominal less real is a simple breakeven proxy affected by premia, not a realized inflation forecast.'),
sources=[('财政部实际收益率','Treasury real yields','https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?field_tdr_date_value=2026&type=daily_treasury_real_yield_curve')],
files=[('treasury-real-comparison.csv','配对 CSV','Joined CSV',1248,'date','2022-01-03','2026-12-31')]),
dict(key='bls-cpi',group='rates',title=('实际通胀与市场补偿','Realized inflation and market compensation'),target='../curves/#cpi-study',
period=('2022-01 至 2026-12 · 60国债月 / 57可算CPI同比 · BLS 2027-01-01提取','2022-01 to 2026-12 · 60 Treasury months / 57 computable CPI YoY months · BLS Jan 1, 2027 extract'),
measure=('BLS美国城市平均CPI-U非季调、全项目/核心，同月去年指数计算同比百分比；国债取每月最后真实公布日5/10年名义减实际，基点。三个同比缺值不补，CPI发布晚于观察月，期限与含义不一致，不是预测或回测。','BLS U.S. city average NSA CPI-U headline and core, exact same-calendar-month prior-year comparison in percent; last actual Treasury publication per month, 5/10Y nominal minus real in bp. Three YoY gaps preserved, CPI released after observation month, different horizons and measures; not a forecast or backtest.'),
sources=[('BLS原始系列与发布','BLS series and release','https://www.bls.gov/news.release/archives/cpi_12102026.htm'),('10月同比说明','October YoY notice','https://www.bls.gov/cpi/notices/2026/12m-changes-202610.htm')],
files=[('bls-cpi-comparison.csv','月度对照CSV','Monthly comparison CSV',60,'month','2022-01','2026-12')]),
dict(key='bls-labor',group='rates',title=('劳动力市场三项月度指标','Three monthly labor-market measures'),target='../curves/#labor-study',
period=('2022-01 至 2026-12 · 60历月槽位 / 58实际观测 · BLS 2027-01-02提取','2022-01 to 2026-12 · 60 calendar slots / 58 observed months · BLS Jan 2, 2027 extract'),
measure=('BLS CPS住户调查季调失业率、参与率及就业人口比，分母不同，原值百分比；同比为百分点差。2025-10缺报、2026-12待公布、2026-10同比缺基期；推算与公布就业人口比差额不解释为未观测人群。','BLS CPS seasonally adjusted unemployment, participation and employment-population rates, different denominators and original percentages; YoY is a percentage-point change. October 2025 missing, December 2026 unpublished, October 2026 YoY unavailable. Implied vs reported employment/population difference is not an unmeasured population.'),
sources=[('BLS 2026-12-04发布','BLS Dec 4, 2026 release','https://www.bls.gov/news.release/archives/empsit_12042026.htm'),('停摆影响说明','Shutdown collection note','https://www.bls.gov/cps/methods/2025-federal-government-shutdown-impact-cps.htm')],
files=[('bls-labor-monthly.csv','月度劳动力CSV','Monthly labor CSV',60,'month','2022-01','2026-12')]),
dict(key='treasury-bills',group='rates',title=('国库券的两种报价','Two Treasury bill quote conventions'),target='../curves/#bill-study',
period=('2022-01-03 至 2026-12-31 · 7 个期限类别 / 8,736 个位置 · 7,757 个完整配对，979 缺报','2022-01-03 to 2026-12-31 · 7 tenor categories / 8,736 slots · 7,757 pairs, 979 unavailable'),
measure=('银行贴现率与票息等价收益率，CSV 为基点；两种分母与年化口径不同。新增短期限不回填；报价差不是投资收益或实际成交价。','Bank discount and coupon-equivalent yields, CSV in bp; denominators and annual conventions differ. Newly introduced tenors are not backfilled; quote gaps are not returns or executed prices.'),
sources=[('财政部票据报价','Treasury bill quotations','https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?field_tdr_date_value=2026&type=daily_treasury_bill_rates')],
files=[('treasury-bill-quotes.csv','报价 CSV','Quote CSV',8736,'date','2022-01-03','2026-12-31')]),
dict(key='treasury-auctions',group='rates',title=('名义国债一级拍卖与配售','Nominal Treasury note auctions and allotments'),target='../bonds/#treasury-auction-study',
period=('2022-01-12 至 2026-12-28 · 178 场已公布拍卖 · 2027-01-01 UTC新版Fiscal Data提取','2022-01-12 to 2026-12-28 · 178 published auctions · Jan 1, 2027 UTC Fiscal Data v2 extract'),
measure=('财政部原始2/5/10年名义固定利率票据，实际剩余期限与重开单列；原始美元面额、最高收益率百分比和公布投标倍数。竞标份额排除非竞标/SOMA，间接投标不等于外国持仓，不是二级收益率或收益预测。','Treasury original 2/5/10-year nominal fixed-rate notes, with offered remaining term and reopening retained; original USD par, high yield percent and published bid-to-cover. Competitive shares exclude noncompetitive/SOMA; indirect is not foreign ownership, secondary yields or a return forecast.'),
sources=[('财政部Fiscal Data新版拍卖','Treasury Fiscal Data updated auctions','https://fiscaldata.treasury.gov/datasets/treasury-securities-auctions-data/auctions'),('官方竞标类别','Official bidder categories','https://www.treasurydirect.gov/help-center/faqs/auction-faqs/')],
files=[('treasury-note-auctions.csv','拍卖 CSV','Auctions CSV',178,'auction_date','2022-01-12','2026-12-28')]),
dict(key='dollar-yields',group='rates',title=('美元与利率共同波动','Dollar and yield co-movement'),target='../portfolio/#dollar-risk-study',
period=('2022-01-03 至 2026-12-24 · 1,243 个共同水平 / 1,242 对变动 · H.10 12月28日版本','2022-01-03 to 2026-12-24 · 1,243 common levels / 1,242 paired changes · H.10 Dec 28 vintage'),
measure=('美联储名义广义美元指数变化百分比与2年/10年CMT变动基点；缺失日期不插值，间隔可跨多日。滚动Pearson相关不是双资产投资回报或预测。','Fed broad nominal dollar index percentage changes and 2Y/10Y CMT changes in bp; no missing-date interpolation and gaps may span days. Rolling Pearson association is not two-asset investment returns or forecasts.'),
sources=[('美联储H.10','Federal Reserve H.10','https://www.federalreserve.gov/releases/h10/summary/jrxwtfb_nb.htm'),('财政部利率','Treasury rates','https://home.treasury.gov/policy-issues/financing-the-government/interest-rate-statistics/')],
files=[('dollar-rates-paired.csv','配对 CSV','Paired CSV',1242,'date','2022-01-04','2026-12-24')]),
dict(key='dollar-monthly',group='rates',title=('三组名义与实际美元指数','Three nominal and real dollar indexes'),target='../cross-border/#dollar-monthly-study',
period=('2006-01 至 2026-11 · 251个共同月 / 1,506原值 · H.10 2026-12-08发布','2006-01 to 2026-11 · 251 common months / 1,506 original levels · H.10 Dec 8, 2026 release'),
measure=('美联储H.10广义、AFE及EME六条月度指数，经商品与服务贸易权重及实际口径的相对消费价格调整。按同一选定月独立归一化，每次从原始水平计算百分比变化，并非单国通胀、投资收益或因果拆分。12月未包含于固定版本，不插补。','Fed H.10 broad, AFE and EME monthly nominal and real indexes, goods/services trade weights and CPI adjustment of real series. Independently rebase each to the same month and calculate percentage changes from the original levels, not national inflation, investment returns or causal attribution. December absent from frozen vintage; no fill.'),
sources=[('美联储指数定义与月表','Federal Reserve index definitions and monthly series','https://www.federalreserve.gov/releases/H10/summary/default.htm'),('方法修订与权重','Method revision and weights','https://www.federalreserve.gov/releases/h10/h10_technical_qa.htm')],
files=[('fed-h10-monthly-indices.csv','六序列原值 CSV','Six-series original CSV',251,'month','2006-01','2026-11')]),
dict(key='tic-global',group='capital',title=('跨境证券持仓、交易与估值','Cross-border holdings, transactions and valuation'),target='../cross-border/#tic-history',
period=('2023-01 至 2026-10 · 46 个持仓月 / 45 个完整交易月 · 2026-12-30 固定提取','2023-01 to 2026-10 · 46 holdings months / 45 complete transaction months · frozen Dec 30, 2026 extract'),
measure=('美国财政部TIC SLT，美元百万；国外居民持有美国长期证券，四类证券及总计。1月仅持仓起点，差额不自动算交易，正净销售为外国净买入。','U.S. Treasury TIC SLT, USD millions; foreign holdings of U.S. long-term securities, four classes and total. January is holdings baseline only; residual is not automatically a transaction; positive net U.S. sales denote foreign net purchases.'),
sources=[('TIC官方原表','TIC official table','https://ticdata.treasury.gov/resource-center/data-chart-center/tic/Documents/slt_table1.txt'),('TIC口径FAQ','TIC definitions FAQ','https://home.treasury.gov/data/treasury-international-capital-tic-system-home-page/frequently-asked-questions-regarding/ticfaq2')],
files=[('tic-monthly.csv','汇总 CSV','Aggregate CSV',46,'date','2023-01','2026-10')]),
dict(key='tic-geography',group='capital',title=('五个报告地的可比样本','Five reporting locations'),target='../cross-border/#tic-geography',
period=('2023-01 至 2026-10 · 5 地 × 46 月末 / 230 行 · 每地45个完整交易月','2023-01 to 2026-10 · 5 locations × 46 month-ends / 230 rows · 45 comparable transaction months per location'),
measure=('同一TIC原表，英国、日本、中国内地、卢森堡、开曼群岛；美元百万。报告或托管所在地不等于最终所有者，不是世界排名或可加总全球总量。','Same TIC table: United Kingdom, Japan, mainland China, Luxembourg, Cayman Islands; USD millions. Reporting/custody location is not beneficial ownership; neither exhaustive ranking nor a world total.'),
sources=[('TIC官方原表','TIC official table','https://ticdata.treasury.gov/resource-center/data-chart-center/tic/Documents/slt_table1.txt')],
files=[('tic-geography.csv','报告地 CSV','Location CSV',230,'date','2023-01','2026-10')]),
dict(key='japan-mof',group='capital',title=('日本跨境证券交易','Japan international securities transactions'),target='../cross-border/#japan-mof-study',
period=('2022-01-02 至 2026-12-19 · 259 个完整周 · 2026-12-24 财务省版本','2022-01-02 to 2026-12-19 · 259 complete weeks · MOF Dec 24, 2026 vintage'),
measure=('指定主要投资者的居民对外与非居民对内证券交易，原单位亿日元，正为净取得；两个方向及三类别独立公布、保留舍入差。不涵盖全部国际收支，不与TIC的USD存量与估值相加。','Designated major investor reports of resident outward and nonresident inward securities transactions, in units of 100m JPY; positive means net acquisition. Directions and classes use separately published values and preserve rounding. Not full BOP; not added to TIC USD stocks or valuation.'),
sources=[('日本财务省ITS统计','Japan MOF ITS statistics','https://www.mof.go.jp/english/policy/international_policy/reference/itn_transactions_in_securities/'),('原始周度CSV','Original weekly CSV','https://www.mof.go.jp/policy/international_policy/reference/itn_transactions_in_securities/week.csv')],
files=[('japan-mof-weekly.csv','完整周度 CSV','Weekly CSV',259,'week_end','2022-01-08','2026-12-19')]),
dict(key='fed-etf',group='capital',title=('美国ETF部门资产与交易','U.S. ETF sector assets and transactions'),target='../flows/#etf-study',
period=('2012Q1 至 2026Q3 · 59 季 / 885 个季度分类行 · 2026-12-10 Z.1版本','2012Q1 to 2026Q3 · 59 quarters / 885 quarter-category rows · Dec 10, 2026 Z.1 vintage'),
measure=('美联储部门期末余额、非季调季度交易及季调年率交易，原始美元百万（年率字段为百万/年）。工具与投资目标分类不同；不可把年率直接减余额、称为投资者申赎或ETF回报。','Fed sector end-quarter stocks, unadjusted quarterly transactions and seasonally adjusted annual-rate transactions, original USD millions (annual-rate millions/year). Instrument and objective classifications differ; never subtract SAAR from stocks or call these investor subscriptions or ETF returns.'),
sources=[('美联储Z.1余额表','Fed Z.1 stock table','https://www.federalreserve.gov/releases/z1/20261210/html/S124_3_s.htm'),('交易表','Transaction table','https://www.federalreserve.gov/releases/z1/20261210/html/S124_3_t.htm')],
files=[('fed-etf-quarterly.csv','ETF部门 CSV','ETF sector CSV',885,'quarter','2012:Q1','2026:Q3')]),
dict(key='fed-issuance',group='capital',title=('非金融企业股本发行与退出','Nonfinancial corporate equity issuance and retirement'),target='../equities/#issuance-study',
period=('1996Q4–2026Q3：120 季；1994-01–2026-09：393 月 · 2026-12-18 EFA版本','1996Q4–2026Q3: 120 quarters; 1994-01–2026-09: 393 months · Dec 18, 2026 EFA vintage'),
measure=('美联储美国本土非金融企业（排除权益型REIT），美元十亿/季度或月。净发行与总发行、回购和并购退出分开；月度IPO/SEO是部分渠道，不能与季度总发行强行对账。','Fed U.S. domestic nonfinancial corporations excluding equity REITs, USD billions per quarter or month. Net issuance distinct from gross issuance, repurchases and M&A retirements; monthly IPO/SEO are selected channels, not a full gross-issuance reconciliation.'),
sources=[('美联储EFA原项目','Fed EFA project','https://www.federalreserve.gov/releases/efa/efa-project-equity-issuance-retirement.htm')],
files=[('fed-issuance-quarterly.csv','季度 CSV','Quarterly CSV',120,'quarter','1996Q4','2026Q3'),('fed-issuance-monthly.csv','月度 CSV','Monthly CSV',393,'month_end','1994-01-31','2026-09-30')]),
dict(key='fed-reserves',group='capital',title=('联储准备金会计桥','Fed reserve accounting bridge'),target='../flows/#fed-reserve-study',
period=('2022-01-05 至 2026-12-30 · 261 个完整周三 · H.4.1 12月31日版本','2022-01-05 to 2026-12-30 · 261 complete Wednesdays · H.4.1 Dec 31 vintage'),
measure=('美联储表1同日非季调余额，美元百万。供应减吸收等于准备金（公布舍入项单列）；其他吸收因素为有符号派生余项，不是实际交易或市场流动性预测。','Fed Table 1 same-day NSA stock levels, USD millions. Supply less absorption equals reserves (publication rounding separated); other absorbing factors are signed derived remainder, not transactions or a liquidity forecast.'),
sources=[('美联储H.4.1表1','Fed H.4.1 Table 1','https://www.federalreserve.gov/releases/h41/20261231/'),('FRED供应因素','FRED supplying factors','https://fred.stlouisfed.org/series/WTFSRFL')],
files=[('fed-reserves-weekly.csv','准备金 CSV','Reserves CSV',261,'date','2022-01-05','2026-12-30')]),
dict(key='treasury-debt',group='capital',title=('美国财政债务余额结构','U.S. federal debt balances'),target='../flows/#treasury-debt-study',
period=('2022-01-03 至 2026-12-30 · 1,251 公布日 / 60 月 · 2027-01-02 UTC提取','2022-01-03 to 2026-12-30 · 1,251 reporting dates / 60 months · Jan 2, 2027 UTC extract'),
measure=('美国财政部 Debt to the Penny 原值（美元、美分），公众持有含联储与境外持有人；政府内部持有为联邦政府账户。月度取实际最后公布观测，余额变动并非现金流、赤字或发行。','Treasury Debt to the Penny original dollars and cents; public holdings include Federal Reserve and foreign holders, intragovernmental holdings are federal accounts. Last actual monthly observation; changes in stocks are not cash flows, deficits or issuance.'),
sources=[('财政部债务原始资料','Treasury Debt to the Penny','https://fiscaldata.treasury.gov/datasets/debt-to-the-penny/debt-outstanding')],
files=[('treasury-debt-daily.csv','日度原值CSV','Daily source CSV',1251,'record_date','2022-01-03','2026-12-30')]),
dict(key='census-trade',group='capital',title=('美国商品与服务贸易差额','U.S. goods and services trade balances'),target='../flows/#census-trade-study',
period=('2021-01–2026-12 · 72历月槽位 / 70实际观测 · 2026-12-08版本','2021-01–2026-12 · 72 calendar slots / 70 published months · Dec 8, 2026 vintage'),
measure=('Census/BEA国际收支口径商品与服务贸易，名义季调美元百万；月/同比变化、完整连续12月及官方年度分开，舍入项单列。2026年11/12月未发布，2026年度仅1–10月；非资本流或收益。','Census/BEA goods on BOP basis and services, nominal seasonally adjusted USD millions; separate MoM/YoY, complete trailing 12 months and reported years with explicit rounding. Nov/Dec 2026 unpublished; 2026 annual row only Jan–Oct. Not capital flows or returns.'),
sources=[('官方历史统计','Official historical table','https://www.census.gov/foreign-trade/statistics/historical/seas.html'),('BEA 12月8日发布','BEA Dec 8 release','https://www.bea.gov/news/2026/us-international-trade-goods-and-services-october-2026')],
files=[('census-trade-monthly.csv','月度CSV','Monthly CSV',72,'month','2021-01','2026-12'),('census-trade-annual.csv','年度CSV','Reported year CSV',6,'year','2021','2026')]),
dict(key='treasury-interest',group='capital',title=('国债利息费用的月度与财政年度','Treasury interest expense: monthly and fiscal-year-to-date'),target='../flows/#treasury-interest-study',
period=('2021-01 至 2026-11 · 71月 × 38分类 = 2,698原始行 · 2026-12-04发布','2021-01 to 2026-11 · 71 months × 38 categories = 2,698 source rows · Dec 4, 2026 release'),
measure=('美国财政部月度及财政年度累计利息费用，美元与美分；公共发行证券修正权责发生制、政府账户系列部分现金制。同比同月，十月累计重置；两类合计不等于预算净利息、余额变化或有效利率。','Treasury monthly and fiscal-YTD expense, dollars and cents; public issues modified accrual, some GAS cash basis. Same-month YoY, October fiscal reset; category sum is not budget net interest, stock change or an effective interest rate.'),
sources=[('财政部利息费用原始资料','Treasury interest expense source','https://fiscaldata.treasury.gov/datasets/interest-expense-debt-outstanding/interest-expense')],
files=[('treasury-interest-monthly.csv','71月汇总CSV','71-month aggregate CSV',71,'record_date','2021-01-31','2026-11-30'),('treasury-interest-leaf.csv','原始分类CSV','Source category CSV',2698,'record_date','2021-01-31','2026-11-30')]),
dict(key='cftc-positions',group='commodity',title=('CFTC期货持仓类别','CFTC futures positioning categories'),target='../futures/#cot-study',
period=('2022-01-04 至 2026-12-28 · 3 市场 × 262 报告日 · 3,930 个市场日类别行','2022-01-04 to 2026-12-28 · 3 markets × 262 report dates · 3,930 market-date-category rows'),
measure=('CFTC黄金COMEX、WTI NYMEX、玉米CBOT仅期货合约，按合约数和单边未平仓量。报告日非发布日期，改为每周两次的发布节奏及缺报不作回填；净多空不等于美元资金流入或价格。','CFTC COMEX gold, NYMEX WTI, CBOT corn futures-only contracts and single-sided open interest. Report date differs from release; semiweekly transition and absent records are not filled. Net contracts are not dollar flows or prices.'),
sources=[('CFTC原始数据','CFTC source dataset','https://publicreporting.cftc.gov/Commitments-of-Traders/Disaggregated-Futures-Only/72hh-3qpy'),('分类说明','Explanatory notes','https://www.cftc.gov/MarketReports/CommitmentsofTraders/DisaggregatedExplanatoryNotes/index.htm')],
files=[('cftc-cot-positions.csv','持仓 CSV','Positions CSV',3930,'report_date','2022-01-04','2026-12-28')]),
dict(key='eia-supply',group='commodity',title=('原油供应与炼厂运行','Crude supply and refinery activity'),target='../futures/#eia-supply-study',
period=('2022-01-07 至 2026-12-25 · 260 周 / 1,040 公布值 · 2026-12-30 EIA版本','2022-01-07 to 2026-12-25 · 260 weeks / 1,040 published values · Dec 30, 2026 EIA vintage'),
measure=('EIA生产、净进口、炼厂原油投入（千桶/日）与产能利用率（原值十分之一百分点）；四周算术均值、部分流量差不等于库存变化或官方调整。生产估计精度2024-11-15变动。','EIA production, net crude imports, refiner crude input (kb/d) and utilization (integer tenths of a percentage point); four-week arithmetic means, partial flow gap is not stock change or official adjustment. Production estimate rounding changed Nov 15, 2024.'),
sources=[('EIA周度供给估计','EIA weekly supply estimates','https://www.eia.gov/dnav/pet/PET_SUM_SNDW_DCUS_NUS_W.htm'),('统计方法说明','Source documentation','https://www.eia.gov/dnav/pet/pet_sum_sndw_a_epc0_eex_mbblpd_w.htm')],
files=[('eia-supply-weekly.csv','供给及炼厂 CSV','Supply and refinery CSV',260,'week_end','2022-01-07','2026-12-25')]),
dict(key='eia-crude',group='commodity',title=('美国商业原油与战略储备','U.S. commercial crude and SPR'),target='../futures/#eia-crude-study',
period=('2022-01-07 至 2026-12-25 · 260 个周五 · 2026-12-30 EIA版本','2022-01-07 to 2026-12-25 · 260 Fridays · Dec 30, 2026 EIA vintage'),
measure=('EIA原油库存（商业不含租赁库存与SPR），千桶。商业库存为调查估计，可能修订；52周比较为364日实际日期，不是季节调整、购销交易或期货收益。','EIA crude stocks (commercial excludes lease stocks and SPR), thousand barrels. Commercial stocks are survey estimates subject to revision; 52-week comparison is an actual 364-day reference, not seasonal adjustment, transactions or futures returns.'),
sources=[('EIA周度库存表','EIA weekly stock table','https://www.eia.gov/dnav/pet/pet_stoc_wstk_dcu_NUS_W.htm'),('调查说明','Survey methodology','https://www.eia.gov/petroleum/supply/weekly/pdf/com-crude-stocks-methodology.pdf')],
files=[('eia-crude-weekly.csv','库存 CSV','Stocks CSV',260,'week_end','2022-01-07','2026-12-25')])]
def pair(tag,words,attrs=''):
    zh,en=words
    return f'<{tag}{attrs} data-zh="{html.escape(zh,quote=True)}" data-en="{html.escape(en,quote=True)}">{html.escape(en,quote=False)}</{tag}>'
def link(url,words,download=False,kind=''):
    return pair('a',words,f' href="{html.escape(url,quote=True)}"'+(' download' if download else '')+(f' data-evidence-link="{kind}"' if kind else ''))
def check_sources():
    assert len(RECORDS)==20
    seen=set()
    for r in RECORDS:
        route,_,anchor=r['target'].partition('#');page=route.removeprefix('../')+'index.html'
        for prefix in ('','zh/'):
            content=(DOCS/(prefix+page)).read_text()
            assert not anchor or re.search(r'\bid="'+re.escape(anchor)+r'"',content),(prefix,r['target'])
        for filename,_,_,count,field,first,last in r['files']:
            assert filename not in seen;seen.add(filename)
            with (DOCS/'assets'/filename).open() as f:rows=list(csv.DictReader(f))
            assert len(rows)==count and min(x[field] for x in rows)==first and max(x[field] for x in rows)==last,filename
    assert len(seen)==24
    assert seen=={x.name for x in (DOCS/'assets').glob('*.csv')},'Catalogue must cover every public data CSV'
def block():
    check_sources()
    rows=[]
    for gid,zh,en,zd,ed in GROUPS:
        body=[]
        for r in [x for x in RECORDS if x['group']==gid]:
            actions=[link(r['target'],('进入研究 →','Explore study →'),kind='study')]
            actions += [link('/assets/'+f[0],(f[1],f[2]),True,'download') for f in r['files']]
            actions += [link(s[2],(s[0],s[1]),kind='source') for s in r['sources']]
            body.append('<li class="evidence-row" data-evidence-key="'+r['key']+'"><div class="evidence-row-title">'+pair('h4',r['title'])+pair('p',r['period'],' class="evidence-period"')+'</div><div class="evidence-row-content">'+pair('p',r['measure'])+'<div class="evidence-actions">'+' '.join(actions)+'</div></div></li>')
        rows.append(f'<section class="evidence-group" id="evidence-{gid}">'+pair('h3',(zh,en))+pair('p',(zd,ed),' class="evidence-group-intro"')+'<ol class="evidence-rows">'+'\n'.join(body)+'</ol></section>')
    output=BEGIN+'\n<section class="evidence-index" id="evidence-index" aria-labelledby="evidence-title">'+pair('span',('固定历史版本 · 非实时','Frozen historical vintages · not live'),' class="evidence-kicker"')+pair('h2',('三、已接入的真实研究证据','3. Published research evidence'),' id="evidence-title"')+pair('p',('十九项研究，二十三份结构化数据下载。资料来自公开官方统计，图表与推导由本项目制作；观察期与发布/提取日不是同一概念。每次更新须重新核对口径和历史修订。','Nineteen studies, twenty-three structured data downloads. The records come from published official statistics, while this project builds the charts and derivations; observation dates differ from publication/retrieval dates. Recheck definitions and historical revisions at each update.'),' class="evidence-intro"')
    output+='<div class="evidence-directory" role="navigation" aria-label="Evidence chapters" data-aria-zh="证据章节目录" data-aria-en="Evidence chapters">'+' '.join(link('#evidence-'+gid,(zh,en)) for gid,zh,en,_,_ in GROUPS)+' '+link('#synthetic-labs',('合成实验','Synthetic labs'))+' '+link('#future-sources',('后续来源','Future sources'))+'</div>'
    filters='<div class="evidence-search" id="evidence-search" role="search" aria-label="Search research evidence" data-aria-zh="检索研究证据" data-aria-en="Search research evidence" hidden><label for="evidence-query">'+pair('span',('关键词（研究名称、来源或文件）','Keyword (study, source or file)'))+'<input id="evidence-query" type="search" autocomplete="off" spellcheck="false"></label><label for="evidence-category">'+pair('span',('研究分类','Research category'))+'<select id="evidence-category">'+pair('option',('全部研究','All studies'),' value="all"')+''.join(pair('option',(zh,en),f' value="{gid}"') for gid,zh,en,_,_ in GROUPS)+'</select></label>'+pair('button',('清除筛选','Clear filters'),' id="evidence-reset" type="button"')+'<p class="evidence-count" id="evidence-count" role="status" aria-live="polite" aria-atomic="true"></p></div>'
    filters+=pair('p',('没有符合筛选条件的研究。试试其他关键词或清除筛选。','No matching research. Try another keyword or clear the filters.'),' class="evidence-empty" id="evidence-empty" hidden')
    output+=filters+'\n'+'\n'.join(rows)+ '</section>\n'+END
    return output
def build(check=False):
    content=PAGE.read_text();result=block()
    assert BEGIN in content and END in content
    updated=re.sub(re.escape(BEGIN)+r'[\s\S]*?'+re.escape(END),lambda _:result,content,count=1)
    # Version the small local filter separately from the approved evidence CSS.
    for ext in ('css','mjs'):
        asset='evidence-search.'+ext
        digest=hashlib.sha256((DOCS/'assets'/asset).read_bytes()).hexdigest()[:12]
        ref='/assets/'+asset+'?v='+digest
        pattern=r'<(?:link rel="stylesheet" href|script type="module" src)="/assets/'+re.escape(asset)+r'[^"]*">(?:</script>)?'
        tag='<link rel="stylesheet" href="'+ref+'">' if ext=='css' else '<script type="module" src="'+ref+'"></script>'
        if re.search(pattern,updated):updated=re.sub(pattern,lambda _:tag,updated,count=1)
        else:
            closing='</head>' if ext=='css' else '</body>'
            updated=updated.replace(closing,tag+closing,1)
    if check:assert updated==content,'Evidence index or asset references need regeneration'
    else:PAGE.write_text(updated)
if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--check',action='store_true');args=parser.parse_args();build(args.check)
