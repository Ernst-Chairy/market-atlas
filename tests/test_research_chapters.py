import importlib.util,re,unittest,hashlib
from html.parser import HTMLParser
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('chapters',ROOT/'scripts/build_research_chapters.py')
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
class ChapterTests(unittest.TestCase):
    def test_native_targets_and_index(self):
        m.build(True)
        css=ROOT/'docs/assets/research-chapters.css'
        ver=hashlib.sha256(css.read_bytes()).hexdigest()[:12]
        for room,(_,_,chapters) in m.PAGES.items():
            ids=[r[0] for r in chapters]
            for prefix in ('','zh/'):
                source=(ROOT/'docs'/prefix/room/'index.html').read_text()
                index=source.split(m.START)[1].split(m.END)[0]
                self.assertEqual(re.findall(r'<a href="#([^"]+)"',index),ids)
                self.assertEqual(re.findall(r'data-chapter-end="([^"]+)"',source),ids)
                self.assertEqual(source.count('href="#research-chapters"'),len(ids))
                self.assertIn('research-chapters.css?v='+ver,source)
                self.assertEqual(source.count('role="navigation" aria-labelledby="chapter-title"'),1)
                for id in ids:
                    self.assertRegex(source,r'<section[^>]*id="'+id+r'"[^>]*tabindex="-1"')
                    self.assertEqual(source.count('id="'+id+'"'),1)
                self.assertEqual(source.count('<nav'),1) # original mast only
