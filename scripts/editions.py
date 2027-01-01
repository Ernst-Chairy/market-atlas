"""Build native HTML editions; edit docs/<route>/index.html and its paired data attributes."""
from pathlib import Path
import re,html,csv,sys
from urllib.parse import urljoin
root=Path(__file__).resolve().parents[1]/'docs'
routes=('', 'flows','bonds','curves','futures','equities','cross-border','portfolio','options','methodology')
def bilingual(zh,en):
    return 'data-zh="'+html.escape(zh,quote=True)+'" data-en="'+html.escape(en,quote=True)+'"'
def curve():
    with (root/'assets/treasury-monthly.csv').open() as file:
        row=list(csv.DictReader(file))[-1]
    data=[(3,'3m'),(6,'6m'),(12,'1y'),(24,'2y'),(36,'3y'),(60,'5y'),(84,'7y'),(120,'10y'),(240,'20y'),(360,'30y')]
    keys=list(row)[1:]
    # A linear maturity axis, from 0 to 30 years. All yields are derived from the archived CSV.
    xy=[(48+month/360*350, 146-(int(row[key])/100-4)*120) for (month,_),key in zip(data,keys)]
    labels=''.join(f'<text x="38" y="{146-(v-4)*120+4}" text-anchor="end">{v:.2f}%</text><path d="M48 {146-(v-4)*120}H398"/>' for v in (4,4.25,4.5,4.75,5))
    ticks=''.join(f'<text x="{48+year/30*350}" y="169" text-anchor="middle">{year}y</text>' for year in (0,5,10,15,20,25,30))
    line=' '.join(f'{x:.2f},{y:.2f}' for x,y in xy)
    dots=''.join(f'<circle cx="{x:.2f}" cy="{y:.2f}" r="3.5"><title>{label}: {int(row[key])/100:.2f}%</title></circle>' for (x,y),(_,label),key in zip(xy,data,keys))
    date=row['date']
    return f'''<figure class="snapshot" aria-labelledby="snapshot-title"><figcaption><span class="snapshot-date" {bilingual("历史数据 · "+date,"HISTORICAL DATA · "+date)}>HISTORICAL DATA · {date}</span><h2 id="snapshot-title" {bilingual("美国国债收益率曲线","U.S. Treasury yield curve")}>U.S. Treasury yield curve</h2></figcaption><svg class="snapshot-chart" viewBox="0 0 430 180" role="img" aria-label="U.S. Treasury yields from 3 months to 30 years, {date}" data-aria-zh="{date} 美国国债3个月至30年期限收益率" data-aria-en="U.S. Treasury yields from 3 months to 30 years, {date}"><g class="snapshot-grid">{labels}{ticks}</g><polyline points="{line}" class="snapshot-line"/><g class="snapshot-points">{dots}</g></svg><dl class="snapshot-metrics"><div><dt {bilingual("2年期","2-year")}>2-year</dt><dd>{int(row['24m_bp'])/100:.2f}%</dd></div><div><dt {bilingual("10年期","10-year")}>10-year</dt><dd>{int(row['120m_bp'])/100:.2f}%</dd></div><div><dt {bilingual("10年－2年","10y – 2y")}>10y – 2y</dt><dd>{int(row['120m_bp'])-int(row['24m_bp']):+d} bp</dd></div></dl><a href="curves/" {bilingual("比较历史曲线及数据来源 →","Compare periods & sources →")}>Compare periods &amp; sources →</a></figure>'''
def edition(s,route,zh=False):
    # All original interactive labels remain available in the data attributes.
    s=re.sub(r'<html[^>]*>', '<html lang="'+('zh-Hans' if zh else 'en')+'">',s,count=1)
    s=re.sub(r'(<[A-Za-z][^<>]*\bdata-zh="([^"]*)"[^<>]*\bdata-en="([^"]*)"[^<>]*>)([^<>]*)',lambda m:m[1]+html.escape(html.unescape(m[2 if zh else 3]),quote=False),s)
    s=re.sub(r'(href|src)="(?:\./|\.\./)?assets/',r'\1="/assets/',s)
    s=re.sub(r'<link rel="(?:canonical|alternate)"[^>]*>', '',s)
    suffix=route+'/' if route else ''
    en='https://finance.light-year.space/'+suffix;cn='https://finance.light-year.space/zh/'+suffix
    s=s.replace('</head>',f'<link rel="canonical" href="{cn if zh else en}"><link rel="alternate" hreflang="en" href="{en}"><link rel="alternate" hreflang="zh-Hans" href="{cn}"></head>')
    s=re.sub(r'(<button id="language"[^>]*>)[^<]*',r'\g<1>'+('English' if zh else '中文'),s)
    s=re.sub(r'href="(https://(?:www\.)?light-year\.space/)(?:zh/)?"',lambda m:'href="'+m[1]+('zh/' if zh else '')+'"',s)
    return s.strip()+'\n'
for route in routes:
    p=root/route/'index.html'
    s=p.read_text()
    if not route:s=re.sub(r'<figure class="snapshot"[\s\S]*?</figure>',lambda _:curve(),s)
    for zh in (False,True):
        out=root/('zh' if zh else '')/route/'index.html'
        result=edition(s,route,zh)
        if '--check' in sys.argv:
            assert out.exists() and out.read_text()==result,out
        else:
            out.parent.mkdir(parents=True,exist_ok=True);out.write_text(result)
