"""Independent, local, short-lived rendering worker."""
import sys, json, hashlib
from pathlib import Path
from playwright.sync_api import sync_playwright

cfg=json.load(sys.stdin)
results=[]
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='msedge',headless=True,args=['--mute-audio'])
    try:
        for i,task in enumerate(cfg['tasks'],1):
            folder=Path(cfg['out'])/f'{i:02}'
            folder.mkdir()
            page=browser.new_page(viewport={'width':1600,'height':900},device_scale_factor=1)
            issues=[]
            page.on('pageerror',lambda e:issues.append('pageerror'))
            page.on('console',lambda e:issues.append('console') if e.type=='error' else None)
            try:
                page.goto('http://127.0.0.1:'+str(int(cfg['port']))+'/dev?agent=1')
                page.wait_for_function('window.rdAgent?.version===1',timeout=45000)
                page.add_style_tag(content='#lab #note{visibility:hidden!important}')
                page.wait_for_timeout(800)
                plan=page.evaluate('t=>rdAgent.start(t)',task)
                images=[]
                for ms in plan['captureMs']:
                    frame=page.evaluate('()=>rdAgent.next()')
                    assert frame['ms']==ms
                    if cfg['images']:
                        name=f'{ms:05}.png'
                        data=page.locator('#app').screenshot(path=str(folder/name),timeout=12000)
                        images.append(dict(ms=ms,file=name,sha256=hashlib.sha256(data).hexdigest()))
                result=page.evaluate('()=>rdAgent.finish()')
                result['images']=images
                result['browser']=browser.version
            except Exception as e:
                result=dict(schema=1,task=task,samples=[],failures=[dict(check='worker',message=str(e).splitlines()[0][:200])])
            finally:
                page.close()
            if issues:
                result['failures'].append(dict(check='noErrors',events=issues[:10]))
            result['label']=cfg.get('label')
            result['ok']=not result['failures']
            (folder/'result.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf8')
            results.append(dict(name=task['name'],ok=result['ok'],result=str(folder/'result.json'),failures=result['failures'],samples=len(result['samples']),p95=(result.get('performance') or {}).get('p95')))
    finally:
        browser.close()
print(json.dumps(dict(ok=all(r['ok'] for r in results),runs=results)))
