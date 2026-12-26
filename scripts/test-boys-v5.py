"""Exercise the actual page without contacting production services."""
import json
import re
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1] / 'basketball'
html = (root / 'index.html').read_text()
feed = json.loads((root / 'boys-v5.json').read_text())
snapshot = json.loads(re.search('id="sb-data"[^>]*>(.*?)</script>', html, re.S)[1])
v4 = {r[0]: r[5] for r in snapshot['rankDetails']}
expected = [[n, str(r), str(k), f'{v:.3f}'] for n,r,c,w,l,v,k in feed['rows']]
assert len(expected) == 146
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    for width, mode in [(1400,'live'), (390,'live'), (390,'offline'), (1200,'bad')]:
        page = browser.new_page(viewport=dict(width=width,height=850))
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))

        def handle(route):
            url = route.request.url
            if url.endswith('/basketball/'):
                return route.fulfill(body=html, content_type='text/html')
            if url.endswith('boys-region-games.json'):
                return route.fulfill(path=root / 'boys-region-games.json')
            if url.endswith('boys-v5.json') and mode != 'offline':
                return route.fulfill(json=feed if mode=='live' else dict(feed,rows=feed['rows'][:-1]))
            if 'api=scoreboard' in url and mode != 'offline':
                return route.fulfill(json=dict(snapshot,mode='live'), headers={'Access-Control-Allow-Origin':'*'})
            route.abort()

        page.route('**/*', handle)
        base = 'https://rus.test/basketball/'
        page.goto(base+'#boysRankings')
        page.wait_for_selector('body.loaded .rr-row', timeout=12000)
        actual = page.locator('.rr-row').evaluate_all("""rows=>rows.map(e=>[e.dataset.school,
          ...['.rr-state','.rr-classrank','.rr-rating'].map(s=>e.querySelector(s).textContent)])""")
        assert actual == expected
        assert page.evaluate('Object.fromEntries(Object.entries(simTeams).map(([n,t])=>[n,t.rating]))') == v4
        assert ('saved' in page.locator('.rr-meta').inner_text().lower()) == (mode!='live')
        for c in ['1A','2A','3A','4A','5A','6A']:
            page.locator('label[for="rr-'+c.lower()+'"]').click()
            assert page.locator('.rr-row:visible').count()==sum(r[2]==c for r in feed['rows'])
        page.locator('label[for="rr-3a"]').click()
        page.locator('#rr-searchbox').fill('Juab')
        assert page.locator('.rr-row:visible').count()==1
        page.locator('.rr-row:visible a').click()
        page.wait_for_selector('#team-juab .jp-panel-0')
        juab = next(r for r in expected if r[0]=='JUAB')
        assert page.locator('#team-juab .jp-panel-0 .jp-stats b').all_text_contents()[1:]==['#'+juab[1],'#'+juab[2],juab[3]]
        page.goto(base+'#basketCentral')
        assert expected[0][0] in page.locator('.rr-home-preview').first.text_content()
        page.goto(base+'#boysSimulator')
        page.locator('#sim-once').click()
        assert page.locator('#sim-output').inner_text()
        assert not errors, errors
        print(width, mode, 'passed')
        page.close()
