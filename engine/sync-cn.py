"""Cache YGOCDB text only. A failed update never replaces the last verified file."""
import hashlib,io,json,os,sys,time,urllib.request,zipfile,tempfile,re
from pathlib import Path
root=Path(__file__).resolve().parent/'cache'
root.mkdir(exist_ok=True)
out=root/'cn.json'
def fetch(name):
 for i in range(3):
  try:
   with urllib.request.urlopen('https://ygocdb.com/api/v0/'+name,timeout=15) as r:
    return r.read(32000000)
  except OSError:
   if i==2:raise
   time.sleep(2**i)
def sync():
 if '--daily' in sys.argv and out.exists() and time.time()-out.stat().st_mtime<86400:return
 get=(lambda n:(root/n).read_bytes()) if '--local' in sys.argv else fetch
 md5=get('cards.zip.md5').decode().strip().strip('"').lower()
 if not re.fullmatch('[0-9a-f]{32}',md5):raise ValueError('Invalid checksum format')
 if out.exists():
  try:
   last=json.loads(out.read_text(encoding='utf8'))
   if last['md5']==md5 and len(last['cards'])>10000:
    out.touch();print('中文卡片资料已是最新版本');return
  except (ValueError,TypeError,KeyError):pass
 with zipfile.ZipFile(io.BytesIO(get('cards.zip'))) as z:
  if z.getinfo('cards.json').file_size>128000000:raise ValueError('Oversized metadata')
  raw=z.read('cards.json')
 if hashlib.md5(raw).hexdigest()!=md5:raise ValueError('cards.json MD5 mismatch')
 cards={}
 for row in json.loads(raw).values():
  key=row.get('id')
  if not key:continue
  names=list(dict.fromkeys(n.strip() for k in ('cn_name','sc_name','md_name','nwbbs_n','cnocg_n') if (n:=row.get(k))))
  desc=(row.get('text',{}).get('desc') or '').replace('\r','').strip()
  if names and desc:cards[str(key)]=[names,desc]
 if len(cards)<10000 or '11069680' not in cards:raise ValueError('Incomplete data')
 with tempfile.NamedTemporaryFile('w',encoding='utf8',dir=root,delete=False) as f:
  json.dump(dict(md5=md5,cards=cards),f,ensure_ascii=False,separators=(',',':'))
 os.replace(f.name,out)
 print('百鸽中文资料已更新',len(cards),md5)
if __name__=='__main__':
 try:sync()
 except Exception as err:print('同步失败，继续沿用本地资料',err);sys.exit(1)
