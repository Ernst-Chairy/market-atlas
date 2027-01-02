"""Author a static native chapter index for the long research folios."""
import argparse,hashlib,html,re
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]/'docs'
PAGES={
'flows':(
 ('资金之河 · 研究目录','River of capital · Reading guide'),
 ('一个合成账本与五项独立官方研究。按你的问题选择章节，日期是各数据的实际观察范围，不是实时行情。','One fictional ledger and five independent official studies. Choose a chapter by question. Dates describe observation windows, not live quotes.'),
 [
 ('flow-ledger','调和账本','Reconciliation ledger','合成教学 · 资产余额与流量','Fictional exercise · stocks and flows'),
 ('etf-study','ETF部门资金与交易','ETF assets and transactions','2012Q1–2026Q3 · 美联储','2012Q1–2026Q3 · Federal Reserve'),
 ('fed-reserve-study','联储准备金会计桥','Fed reserve accounting','2022–2026 · 261周三','2022–2026 · 261 Wednesdays'),
 ('treasury-debt-study','美国国债余额','U.S. federal debt','2022–2026 · 1,251公布日','2022–2026 · 1,251 reporting dates'),
 ('treasury-interest-study','国债利息费用','Treasury interest expense','2022–2026.11 · 月/财政累计','2022–Nov 2026 · monthly / fiscal YTD'),
 ('census-trade-study','商品与服务贸易','Goods and services trade','2022–2026.10 · 名义季调','2022–Oct 2026 · nominal seasonally adjusted'),
 ]),
'curves':(
 ('利率的弧线 · 研究目录','Arc of interest · Reading guide'),
 ('从同日收益率曲线切换到倒挂、实际收益率、通胀、劳动市场和短债报价。各章保留独立来源及日期。','Move from same-date yield curves to inversions, real yields, inflation, labor and bill quotation conventions. Each chapter retains its own sources and dates.'),
 [
 ('yield-observatory','名义国债收益率','Nominal Treasury yield curves','2022–2026 · 1,248公布日','2022–2026 · 1,248 published dates'),
 ('inversion-study','倒挂与转正','Inversions and normalization','2022–2026 · 连续公布日','2022–2026 · published observations'),
 ('real-yield-study','实际收益率与通胀补偿','Real yields and breakeven','2022–2026 · 5个共同期限','2022–2026 · five common tenors'),
 ('cpi-study','实际通胀与市场补偿','Inflation and compensation','2022–2026 · 57个可比同比','2022–2026 · 57 comparable YoY months'),
 ('labor-study','劳动力市场','Labor-market measures','2022–2026 · 58个月公布','2022–2026 · 58 observed months'),
 ('bill-study','短期国库券报价','Treasury bill quote conventions','2022–2026 · 7个期限类别','2022–2026 · seven tenor groups'),
 ]),
'futures':(
 ('期货与实物 · 研究目录','Futures and physical markets · Reading guide'),
 ('一个合成保证金练习、官方持仓及两项实物石油研究。合成账本并非真实交易，实物数据也不是期货价格。','One fictional margin exercise, official positions and two physical petroleum studies. The exercise is not an actual trade; physical data are not futures prices.'),
 [
 ('margin-study','保证金与流动性','Margin and liquidity','合成教学 · 逐日结算','Fictional exercise · daily settlement'),
 ('cot-study','期货持仓结构','Futures positioning','2022–2026 · CFTC 262公布日','2022–2026 · CFTC 262 report dates'),
 ('eia-crude-study','原油商业与战略库存','Commercial and strategic crude stocks','2022–2026 · EIA 260观察周','2022–2026 · EIA 260 observed weeks'),
 ('eia-supply-study','原油供给与炼厂活动','Crude supply and refinery activity','2022–2026 · EIA 260观察周','2022–2026 · EIA 260 observed weeks'),
 ]),
'cross-border':(
 ('跨洋潮汐 · 研究目录','Across the tides · Reading guide'),
 ('先沿美国TIC的交易、估值与持仓账本，再比较报告地、日本双向周度证券交易及三组名义与实际美元指数。不同币种、频率和统计范围不可直接相加。','Trace U.S. TIC transactions, valuations and holdings, compare reporting locations, then explore Japan’s two-way weekly securities transactions and three nominal/real dollar baskets. Currencies, frequencies and scopes are not directly additive.'),
 [
 ('tic-observatory','美国TIC持仓与交易','U.S. TIC holdings and transactions','2023–2026.10 · 美国财政部','2023–Oct 2026 · U.S. Treasury'),
 ('tic-geography','五个独立报告地','Five reporting locations','46期持仓 · 45月交易与估值','46 holdings dates · 45 transaction months'),
 ('tic-reconciliation','逐月调和与解释','Monthly reconciliation and explanation','45完整交易月 · 残差保留','45 complete transaction months · residuals retained'),
 ('japan-mof-study','日本双向证券交易','Japan two-way securities transactions','2022–2026.12 · 259周','2022–Dec 2026 · 259 weeks'),
 ('dollar-monthly-study','名义与实际美元指数','Nominal and real dollar indexes','2006–2026.11 · 251月 / 6条序列','2006–Nov 2026 · 251 months / six series'),
 ])
}
START='<!-- BEGIN RESEARCH CHAPTERS -->';END='<!-- END RESEARCH CHAPTERS -->'
def pair(tag,z,e,attrs=''):
    return f'<{tag}{attrs} data-zh="{html.escape(z,quote=True)}" data-en="{html.escape(e,quote=True)}">{html.escape(e)}</{tag}>'
def index(room):
    title,intro,chapters=PAGES[room]
    out=START+'\n<section id="research-chapters" class="research-chapters chapter-target" tabindex="-1" role="navigation" aria-labelledby="chapter-title">'+pair('span','阅览章次','VOLUME INDEX',' class="chapter-kicker"')+pair('h2',*title,' id="chapter-title"')+pair('p',*intro,' class="chapter-lead"')+'<ol>'
    for i,(target,z,e,pz,pe) in enumerate(chapters,1):
        out+=f'<li><a href="#{target}"><span class="chapter-number" aria-hidden="true">{i:02}</span><span>'+pair('span',z,e,' class="chapter-title"')+pair('small',pz,pe,' class="chapter-period"')+'</span><span class="chapter-arrow" aria-hidden="true">↗</span></a></li>'
    return out+'</ol></section>\n'+END
def back(target):
    return f'<p class="chapter-return" data-chapter-end="{target}">'+pair('a','↑ 返回研究目录','↑ Return to reading guide',' href="#research-chapters"')+'</p>'
def prepare(room,source):
    # Only replace the two historical shortcut links by a complete index.
    # Old target IDs and every existing chart/control/source stay unchanged.
    if START not in source:
        if room=='flows':
            for cls in ('etf-entry','fed-reserve-entry'):
                source,n=re.subn(r'<a class="'+cls+r'"[^>]*>[^<]*</a>','',source);assert n==1
            source,n=re.subn(r'<section class="work">',START+'\n'+END+'\n<section class="work chapter-target" id="flow-ledger" tabindex="-1">',source,count=1);assert n==1
        elif room=='curves':
            source,n=re.subn(r'<section class="panel curve-controls">',START+'\n'+END+'\n<section class="panel curve-controls chapter-target" id="yield-observatory" tabindex="-1">',source,count=1);assert n==1
        elif room=='futures':
            for cls in ('cot-entry','eia-crude-entry'):
                source,n=re.subn(r'<a class="'+cls+r'"[^>]*>[^<]*</a>','',source);assert n==1
            source,n=re.subn(r'<section class="work futures-work">',START+'\n'+END+'\n<section class="work futures-work chapter-target" id="margin-study" tabindex="-1">',source,count=1);assert n==1
        else:
            source,n=re.subn(r'<a href="#japan-mof-study" class="mof-entry"[^>]*>[^<]*</a>','',source);assert n==1
            source,n=re.subn(r'<section class="panel curve-controls">',START+'\n'+END+'\n<section class="panel curve-controls chapter-target" id="tic-observatory" tabindex="-1">',source,count=1);assert n==1
            # Exactly the monthly ledger after the reporting-location comparison.
            pos=source.index('id="tic-geography"')
            rest,n=re.subn(r'<section class="panel futures-ledger">','<section class="panel futures-ledger" id="tic-reconciliation">',source[pos:],count=1);assert n==1
            source=source[:pos]+rest
        # Preserve exact IDs and markup, only add focusable fragment targets.
        for target,*_ in PAGES[room][2][1:]:
            source,n=re.subn(r'(<section\b[^>]*\bid="'+target+r'"[^>]*?)>',lambda m:m[1]+' tabindex="-1">',source,count=1);assert n==1,target
        # Return links belong after the full chapter, before the next; the
        # first curves chapter includes its controls, charts and maturity table.
        chapters=PAGES[room][2]
        for i,(target,*_) in enumerate(chapters):
            next_target=chapters[i+1][0] if i+1<len(chapters) else None
            if next_target:
                marker=r'<section\b[^>]*\bid="'+next_target+r'"[^>]*>'
            else:
                marker=r'<noscript>' if room=='flows' else r'<section>\s*<h2 data-zh="如何读懂这组数据"' if room=='curves' else r'</main>'
            match=re.search(marker,source);assert match,(room,target)
            source=source[:match.start()]+back(target)+'\n'+source[match.start():]
        source=source.replace('</head>','<link rel="stylesheet" href="/assets/research-chapters.css?v=VERSION"></head>',1)
    result=re.sub(re.escape(START)+r'[\s\S]*?'+re.escape(END),lambda _:index(room),source,count=1)
    digest=hashlib.sha256((ROOT/'assets/research-chapters.css').read_bytes()).hexdigest()[:12]
    return re.sub(r'(research-chapters\.css\?v=)[^"]+',lambda m:m[1]+digest,result)
def build(check=False):
    for room in PAGES:
        p=ROOT/room/'index.html';s=p.read_text();out=prepare(room,s)
        if check:assert out==s,(room,'chapter index drift')
        else:p.write_text(out)
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--check',action='store_true');build(p.parse_args().check)
