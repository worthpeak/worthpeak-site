from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit
from xml.etree import ElementTree as XML
import json
root=Path(__file__).resolve().parents[1]/'portal-fonte'/'dist'
class Page(HTMLParser):
 def __init__(self,path):
  super().__init__()
  self.path=path
  self.ids=set()
  self.links=[]
  self.h1=0
  self.feed(path.read_text())
 def handle_starttag(self,tag,attrs):
  d=dict(attrs)
  if 'id' in d:self.ids.add(d['id'])
  if tag=='h1':self.h1+=1
  if tag=='img':assert 'alt' in d,self.path
  if tag=='div' and d.get('data-permalink'):
   a=json.loads(d['data-permalink'])
   assert self.path.name=='noticia--'+a['id']+'.html'
  for k in ['href','src']:
   if k not in d:continue
   u=urlsplit(d[k])
   if u.scheme or u.netloc:continue
   self.links.append((u.path.lstrip('./') or self.path.name,u.fragment))
pages={p.name:Page(p) for p in root.glob('*.html')}
errors=set()
for n,p in pages.items():
 if p.h1!=1:errors.add(('h1',n,str(p.h1)))
 for name,anchor in p.links:
  if not (root/name).exists():errors.add(('arquivo',name,''))
  if anchor and name in pages and anchor not in pages[name].ids:errors.add(('âncora',name,anchor))
for path in root.glob('*.xml'):XML.parse(path)
print(len(pages),'documentos e',sum(len(p.links) for p in pages.values()),'referências locais')
for e in sorted(errors):print(e)
if errors:raise SystemExit(1)
