import unittest
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit
import subprocess
import json
from market_atlas.flows import records,reconcile

class PageParser(HTMLParser):
    def __init__(self):super().__init__();self.links=[];self.ids=[];self.labels=[]
    def handle_starttag(self,tag,attrs):
        data=dict(attrs)
        if tag in ('a','link','script'):
            path=data.get('href',data.get('src'))
            if path:self.links.append(path)
        if 'id' in data:self.ids.append(data['id'])
        if 'data-zh' in data or 'data-en' in data:self.labels.append(data)

class SiteTests(unittest.TestCase):
    def test_all_local_links_and_bilingual_strings(self):
        root=Path('docs')
        pages=list(root.rglob('index.html'))
        self.assertEqual(len(pages),20)
        for page in pages:
            source=page.read_text(encoding='utf-8')
            self.assertIn('<html lang="'+('zh-Hans' if page.relative_to(root).parts[0]=='zh' else 'en')+'">',source)
            p=PageParser();p.feed(source)
            self.assertEqual(len(p.ids),len(set(p.ids)))
            self.assertTrue(all(x.get('data-zh') and x.get('data-en') for x in p.labels))
            self.assertIn('language',p.ids)
            self.assertIn('/favicon.svg',p.links)
            self.assertIn('/favicon.ico',p.links)
            for link in p.links:
                u=urlsplit(link)
                if u.scheme or u.netloc:continue
                if not u.path:continue
                target=root/u.path.lstrip('/') if u.path.startswith('/') else page.parent/u.path
                if target.is_dir():target=target/'index.html'
                self.assertTrue(target.is_file(),(page,link))
    def test_python_js_parity(self):
        code="""import {cases,reconcile} from './docs/assets/flows.mjs';console.log(JSON.stringify(cases.map(reconcile)));"""
        js=json.loads(subprocess.check_output(['node','--input-type=module','-e',code],text=True))
        rows=list(records(Path('data/synthetic_flows.csv')))
        self.assertEqual(len(rows),len(js))
        for row,other in zip(rows,js):
            p=reconcile(row)
            self.assertEqual(p['state'],other['state'])
            self.assertEqual(p['flow_direction'],other['direction'])
            for field in ('expected','change','residual'):
                self.assertEqual(None if p[field] is None else int(p[field]*100),other[field])

if __name__=='__main__':unittest.main()

