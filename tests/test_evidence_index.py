"""Native method catalogue must agree with every public pinned dataset."""
import importlib.util,unittest,hashlib
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin,urlparse
ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('index_builder',ROOT/'scripts/build_evidence_index.py')
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
class IndexParser(HTMLParser):
    def __init__(self):super().__init__();self.ids=set();self.links=[];self.keys=[];self.dt=0;self.dd=0
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if 'id' in a:self.ids.add(a['id'])
        if tag=='dt':self.dt+=1
        if tag=='dd':self.dd+=1
        if tag=='li' and 'data-evidence-key' in a:self.keys.append(a['data-evidence-key'])
        if tag=='a' and 'href' in a:self.links.append(a)
def parse(path):
    p=IndexParser();p.feed(path.read_text());return p
class EvidenceIndexTests(unittest.TestCase):
    def test_catalogue_manifest_matches_actual_data(self):
        m.build(True)
        self.assertEqual(len(m.RECORDS),20)
        self.assertEqual(sum(len(r['files']) for r in m.RECORDS),24)
        self.assertEqual({r['group'] for r in m.RECORDS},{'rates','capital','commodity'})
    def test_native_links_and_preserved_questions(self):
        for prefix in ('','zh/'):
            doc=ROOT/'docs'/prefix/'methodology/index.html'
            p=parse(doc)
            self.assertEqual(p.dt,7);self.assertEqual(p.dd,7)
            self.assertIn('105 = 100 − 3 + 8 + 0',doc.read_text())
            self.assertEqual(p.keys,[r['key'] for r in m.RECORDS])
            items=[x for x in p.links if x.get('data-evidence-link')=='study']
            downloads=[x for x in p.links if x.get('data-evidence-link')=='download']
            self.assertEqual(len(items),20);self.assertEqual(len(downloads),24)
            self.assertTrue({'evidence-search','evidence-query','evidence-category','evidence-reset','evidence-count','evidence-empty'}<=p.ids)
            self.assertIn('id="evidence-search" role="search"',doc.read_text())
            for ext in ('css','mjs'):
                asset=ROOT/'docs/assets'/('evidence-search.'+ext)
                self.assertIn('/assets/'+asset.name+'?v='+hashlib.sha256(asset.read_bytes()).hexdigest()[:12],doc.read_text())
            self.assertIn('aria-live="polite"',doc.read_text())
            self.assertNotIn('All current figures are original synthetic teaching examples.',doc.read_text())
            for item in items:
                url=urlparse(urljoin('https://finance.light-year.space/'+prefix+'methodology/',item['href']))
                self.assertEqual(url.netloc,'finance.light-year.space')
                self.assertTrue(url.path.startswith('/'+prefix) and (prefix or not url.path.startswith('/zh/')))
                target=ROOT/'docs'/url.path.lstrip('/')/'index.html'
                self.assertTrue(target.is_file(),target)
                self.assertIn(url.fragment,parse(target).ids)
            for item in downloads:
                self.assertIn('download',item);self.assertTrue((ROOT/'docs'/item['href'].lstrip('/')).is_file())
            for item in p.links:
                if item['href'].startswith('#'):self.assertIn(item['href'][1:],p.ids)
