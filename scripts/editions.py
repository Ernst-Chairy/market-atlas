import hashlib
"""Build native HTML editions; edit docs/<route>/index.html and its paired data attributes."""
from pathlib import Path
import re,html,csv,sys,math
from datetime import date as Date
from urllib.parse import urljoin
root=Path(__file__).resolve().parents[1]/'docs'
routes=('', 'flows','bonds','curves','futures','equities','cross-border','portfolio','options','methodology')
def bilingual(zh,en):
    return 'data-zh="'+html.escape(zh,quote=True)+'" data-en="'+html.escape(en,quote=True)+'"'
def latest_tic_date():
    with (root/'assets/tic-monthly.csv').open() as file:
        latest=list(csv.DictReader(file))[-1]['date']
    return Date.fromisoformat(latest+'-01')
def curve():
    with (root/'assets/treasury-monthly.csv').open() as file:
        row=list(csv.DictReader(file))[-1]
    data=[(3,'3m'),(6,'6m'),(12,'1y'),(24,'2y'),(36,'3y'),(60,'5y'),(84,'7y'),(120,'10y'),(240,'20y'),(360,'30y')]
    keys=list(row)[1:]
    # A linear maturity axis, from 0 to 30 years. All yields are derived from the archived CSV.
    # Approved visual layout: linear maturity axis and dated values still derived from the archived CSV.
    ymin=math.floor(min(int(row[k]) for k in keys)/50)/2
    ymax=max(ymin+1,math.ceil(max(int(row[k]) for k in keys)/50)/2)
    y=lambda v:176-(v-ymin)/(ymax-ymin)*150
    xy=[(53+month/360*480,y(int(row[key])/100)) for (month,_),key in zip(data,keys)]
    labels=''.join(f'<text x="44" y="{y(v)+4:.2f}" text-anchor="end">{v:.2f}%</text><path d="M53 {y(v):.2f}H533"/>' for v in [ymin+i*(ymax-ymin)/4 for i in range(5)])

    ticks=''.join(f'<text x="{53+year/30*480}" y="201" text-anchor="middle">{year}y</text>' for year in (0,5,10,15,20,25,30))
    line=' '.join(f'{x:.2f},{y:.2f}' for x,y in xy)
    area=line+f' {xy[-1][0]:.2f},176 {xy[0][0]:.2f},176'
    dots=''.join(f'<circle cx="{x:.2f}" cy="{y:.2f}" r="3.5"><title>{label}: {int(row[key])/100:.2f}%</title></circle>' for (x,y),(_,label),key in zip(xy,data,keys))
    date=row['date']
    tic_date=latest_tic_date()
    tic_zh=f'美国财政部月度历史观测，数据截至{tic_date.year}年{tic_date.month}月。'
    tic_en=f'U.S. Treasury monthly history · Through {tic_date:%b %Y}.'
    return f'''<figure class="snapshot" aria-labelledby="snapshot-title"><div class="obs-top"><strong {bilingual("市场观测台","Market Observatory")}>Market Observatory</strong><span class="source-state" {bilingual("历史数据 · 非实时","Historical · not live")}>Historical · not live</span></div><figcaption class="obs-title"><h2 id="snapshot-title" {bilingual("美国国债收益率曲线","U.S. Treasury yield curve")}>U.S. Treasury yield curve</h2><span class="snapshot-date stamp">{date}</span></figcaption><svg class="snapshot-chart" viewBox="0 0 560 215" role="img" aria-label="U.S. Treasury yields from 3 months to 30 years, {date}" data-aria-zh="{date} 美国国债3个月至30年期限收益率" data-aria-en="U.S. Treasury yields from 3 months to 30 years, {date}"><defs><linearGradient id="snapshot-area" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#94c9d4" stop-opacity=".20"/><stop offset="1" stop-color="#94c9d4" stop-opacity="0"/></linearGradient></defs><g class="snapshot-grid">{labels}{ticks}</g><polygon points="{area}" fill="url(#snapshot-area)"/><polyline points="{line}" class="snapshot-line"/><g class="snapshot-points">{dots}</g></svg><dl class="snapshot-metrics"><div class="metric"><dt {bilingual("2年期","2-year")}>2-year</dt><dd>{int(row['24m_bp'])/100:.2f}%</dd></div><div class="metric"><dt {bilingual("10年期","10-year")}>10-year</dt><dd>{int(row['120m_bp'])/100:.2f}%</dd></div><div class="metric"><dt {bilingual("10年－2年","10y – 2y")}>10y – 2y</dt><dd>{int(row['120m_bp'])-int(row['24m_bp']):+d} bp</dd></div></dl><div class="obs-foot"><span {bilingual("美国财政部 · 公开历史数据","U.S. Treasury · Published historical data")}>U.S. Treasury · Published historical data</span><a href="curves/" {bilingual("比较曲线与来源 →","Compare curves & sources →")}>Compare curves &amp; sources →</a></div><a class="cross-strip" href="cross-border/"><div><h3 {bilingual("跨境资本流观测室","Cross-border Capital Observatory")}>Cross-border Capital Observatory</h3><p {bilingual(tic_zh,tic_en)}>{tic_en}</p></div><span class="arrow" aria-hidden="true">→</span></a></figure>'''
def edition(s,route,zh=False):
    # All original interactive labels remain available in the data attributes.
    s=re.sub(r'<html[^>]*>', '<html lang="'+('zh-Hans' if zh else 'en')+'">',s,count=1)
    s=re.sub(r'(<[A-Za-z][^<>]*\bdata-zh="([^"]*)"[^<>]*\bdata-en="([^"]*)"[^<>]*>)([^<>]*)',lambda m:m[1]+html.escape(html.unescape(m[2 if zh else 3]),quote=False),s)
    s=re.sub(r'(href|src)="(?:\./|\.\./)?assets/',r'\1="/assets/',s)
    s=re.sub(r'<link rel="(?:canonical|alternate)"[^>]*>', '',s)
    # Use the same durable Market Atlas orbital emblem on every native edition.
    s=re.sub(r'<link rel="(?:shortcut )?icon"[^>]*>', '',s)
    s=s.replace('</head>', '<link rel="icon" href="/favicon.ico" sizes="any"><link rel="icon" type="image/svg+xml" href="/favicon.svg"></head>')
    suffix=route+'/' if route else ''
    en='https://finance.light-year.space/'+suffix;cn='https://finance.light-year.space/zh/'+suffix
    s=s.replace('</head>',f'<link rel="canonical" href="{cn if zh else en}"><link rel="alternate" hreflang="en" href="{en}"><link rel="alternate" hreflang="zh-Hans" href="{cn}"></head>')
    s=re.sub(r'(<button id="language"[^>]*>)[^<]*',r'\g<1>'+('English' if zh else '中文'),s)
    s=re.sub(r'href="(https://(?:www\.)?light-year\.space/)(?:zh/)?"',lambda m:'href="'+m[1]+('zh/' if zh else '')+'"',s)
    # Every existing footer has a single shared copyright line. Keep the
    # existing localized research/disclaimer text and any source credits intact.
    # The static fallback is deterministic; the shared module updates the year.
    copyright_text = '© <time data-copyright-year datetime="2027">2027</time> Isaac Cheney'
    s=re.sub(r'<span>© Market Atlas · Light-Year</span>', '', s)
    s=re.sub(r'<(?:span|p) class="site-copyright">[^<]*<time[^>]*>[^<]*</time>[^<]*</(?:span|p)>', '', s)
    tag='span' if not route else 'p'
    s=re.sub(r'(<footer\b[^>]*>)', lambda m:m[1]+f'<{tag} class="site-copyright">{copyright_text}</{tag}>',s,count=1)
    # Scoped navigation presentation, versioned from bytes for cached deployments.
    for filename,tag,closing in (("nav.css","<link rel=\"stylesheet\" href=\"/assets/nav.css?v={version}\">","</head>"),("nav.mjs","<script type=\"module\" src=\"/assets/nav.mjs?v={version}\"></script>","</body>")):
        version=hashlib.sha256((root/"assets"/filename).read_bytes()).hexdigest()[:12]
        s=re.sub(r'<link rel="stylesheet" href="/assets/nav\.css(?:\?v=[^"]*)?">|<script type="module" src="/assets/nav\.mjs(?:\?v=[^"]*)?"></script>',lambda m: '' if filename in m[0] else m[0],s)
        s=s.replace(closing,tag.format(version=version)+closing,1)
    # Fixed art should arrive before the reader encounters it. Use one
    # orientation-matched request and the same exact URL used by CSS.
    art = {
        '': ('capital-currents.webp','capital-currents-portrait.webp?v=6dfd017e1186'),
        'curves': ('yield-arcs.webp','yield-arcs-portrait.webp?v=a8eeb252546c'),
        'bonds': ('bond-time-landscape.webp?v=4d8743fc8c7e','bond-time-portrait.webp?v=7fdb51f247a6'),
        'cross-border': ('tic-tides-landscape.webp?v=c25e13438c43','tic-tides-portrait.webp?v=56abe3708faf'),
        'equities': ('equity-orchard-landscape.webp?v=afba146bab04','equity-orchard-portrait.webp?v=3a3d758f178c'),
        'flows': ('flow-river-landscape.webp?v=6a932f8f9fba','flow-river-portrait.webp?v=9677966edf50'),
        'futures': ('futures-covenant-landscape.webp?v=b453da3dc3d2','futures-covenant-portrait.webp?v=3fb18867546a'),
        'methodology': ('method-measure-landscape.webp?v=e6fff3145431','method-measure-portrait.webp?v=8a07f87a984c'),
        'options': ('option-futures-landscape.webp?v=2b57907f6a18','option-futures-portrait.webp?v=2cfc8d23829d'),
        'portfolio': ('portfolio-sky-landscape.webp?v=136ad54fe07b','portfolio-sky-portrait.webp?v=cd0390c5c603'),
    }
    # Remove only this owned presentation layer and its previous homepage preload.
    s=re.sub(r'<link rel="preload" as="image" href="/assets/capital-currents\.webp">|<link data-market-art="[^"]+"[^>]*>|<link rel="stylesheet" href="/assets/exhibition-polish\.css(?:\?v=[^"]*)?">','',s)
    version=hashlib.sha256((root/'assets/exhibition-polish.css').read_bytes()).hexdigest()[:12]
    tags=''.join(f'<link data-market-art="{orientation}" rel="preload" as="image" href="/assets/{asset}" media="(orientation: {orientation})">' for orientation,asset in zip(('landscape','portrait'),art[route]))
    # Put image hints early, before render-blocking stylesheet requests.
    s=s.replace('<head>','<head>'+tags,1)
    s=s.replace('</head>',f'<link rel="stylesheet" href="/assets/exhibition-polish.css?v={version}"></head>',1)
    return s.strip()+'\n'
for route in routes:
    p=root/route/'index.html'
    s=p.read_text()
    if not route:
        s=re.sub(r'<figure class="snapshot"[\s\S]*?</figure>',lambda _:curve(),s)
        tic_date=latest_tic_date()
        label_zh=f'截至 {tic_date.year}年{tic_date.month}月'
        label_en=f'Through {tic_date:%b %Y}'
        s=re.sub(r'<small id="tic-coverage"[^>]*>[^<]*</small>',lambda _:f'<small id="tic-coverage" {bilingual(label_zh,label_en)}>{label_en}</small>',s)
    for zh in (False,True):
        out=root/('zh' if zh else '')/route/'index.html'
        result=edition(s,route,zh)
        if '--check' in sys.argv:
            assert out.exists() and out.read_text()==result,out
        else:
            out.parent.mkdir(parents=True,exist_ok=True);out.write_text(result)
