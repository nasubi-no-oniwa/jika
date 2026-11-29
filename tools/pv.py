# 名前の時価のPV（縦 1080×1920・30コマ）。ゲームの時計を1コマずつ進めて撮る
#   python3 tools/pv.py http://localhost:8765/jika/ 出力フォルダ
import sys, json, re
from playwright.sync_api import sync_playwright
URL, OUT = sys.argv[1], sys.argv[2]; FPS = 30
CAP = ['あなたの名前、いくらで売れる？', '名前を入れて、競りにかける。', '値が、どんどんつり上がる。', 'いくらで・誰が・なぜ買ったか。', 'こういう名前も、ある。', 'ランキングは、高い順と安い順。']
NAMES = ['山田太郎', 'はると', 'たなか', 'さくら', 'ポチ', 'ゆうき', '田中', '鈴木', 'なすび', '高橋', '佐藤', 'みさき', 'けんた', 'あおい', 'りく', 'ひなた', 'そうた', 'ゆい', 'たろう', 'はなこ', 'こたろう', 'まさる', 'ちひろ', 'しょうた', 'みお', 'れん', 'かえで', 'だいち', 'つばさ', 'のぞみ', 'タマ', 'シロ', 'クロ', 'モモ', 'ココ', 'レオ', 'ソラ', 'ハナ', 'マロン', 'チョコ', 'むぎ', 'きなこ', 'こむぎ', 'あずき', 'おもち', 'だいふく', 'わさび', 'ごま', 'うめ', 'ゆず']
HELP = """() => {
  const st = document.createElement('style'); st.textContent = '#snd,#skip{display:none!important}#pvcap{position:fixed;left:10px;right:10px;top:7px;z-index:90;text-align:center;font:900 17px/1.3 "Hiragino Sans","Noto Sans CJK JP","Noto Sans JP",sans-serif;color:#2b060c;background:#f6e7b8;border-radius:999px;padding:6px 10px;box-shadow:0 0 0 2px #c9a24a,0 4px 12px #0008;opacity:0;white-space:nowrap}#pvf{position:fixed;left:-22px;top:-22px;width:44px;height:44px;border-radius:50%;background:#ffffffb0;border:3px solid #24140f;box-shadow:0 3px 10px #0007;z-index:95;opacity:0;pointer-events:none}#pvend{position:fixed;inset:0;z-index:99;opacity:0;pointer-events:none;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;text-align:center;color:#f6e7b8;background:repeating-linear-gradient(90deg,#0000 0 26px,#0000002e 26px 34px,#0000 34px 58px,#ffffff0b 58px 64px),linear-gradient(180deg,#6b1321,#3a0911 70%,#22050a)}';
  document.head.appendChild(st);
  const c = document.createElement('div'); c.id = 'pvcap'; document.body.appendChild(c);
  const f = document.createElement('div'); f.id = 'pvf'; document.body.appendChild(f);
  const e = document.createElement('div'); e.id = 'pvend'; document.body.appendChild(e);
  window.__q = [];
  window.__cap = (t, a) => { c.textContent = t; c.style.opacity = a; };
  window.__fin = (x, y, a, s) => { f.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + s + ')'; f.style.opacity = a; };
  window.__ctr = sel => { const r = document.querySelector(sel).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; };
  window.__end = h => { e.innerHTML = h; };
  let lastP = '';
  new MutationObserver(() => { const t = document.getElementById('price').textContent; if (t !== lastP && !document.getElementById('stage').hidden) { if (lastP !== '') window.__q.push('bid'); lastP = t; } }).observe(document.getElementById('price'), { childList: true, characterData: true, subtree: true });
  new MutationObserver(() => { const s = document.getElementById('stamp'); if (!s.hidden) window.__q.push(s.classList.contains('no') ? 'nosale' : 'sold'); }).observe(document.getElementById('stamp'), { attributes: true, attributeFilter: ['hidden'] });
  new MutationObserver(() => { if (!document.getElementById('result').hidden) window.__q.push('cert'); if (document.getElementById('stage').hidden) lastP = ''; }).observe(document.getElementById('result'), { attributes: true, attributeFilter: ['hidden'] });
}"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    # ランキングの見本（名前から計算した本当の額）を先に作る
    c0 = b.new_context(locale='ja-JP'); p0 = c0.new_page(); p0.route('**/*', lambda r: r.continue_() if 'localhost' in r.request.url else r.abort())
    p0.goto(URL + '?dev=1'); p0.wait_for_timeout(700)
    mock = p0.evaluate("ns => { const J = window.__jika, o = {}; ns.forEach((n, i) => { const R = J.judge(n); o[J.hkey(R.k)] = { n: R.name, b: R.b, ts: 1000 + i }; }); return JSON.stringify(o); }", NAMES)
    print('見本', [(v['n'], v['b']) for v in sorted(json.loads(mock).values(), key=lambda v: -v['b'])][:6]); c0.close()
    def handle(route):
        req = route.request; u = req.url
        if req.method == 'GET': return route.fulfill(status=200, content_type='application/json', body=mock if '/jika/n.json' in u else 'null')
        return route.fulfill(status=200, content_type='application/json', body='128' if '/jika/c.json' in u else (req.post_data or 'null'))
    c = b.new_context(viewport={'width': 405, 'height': 720}, device_scale_factor=8 / 3, has_touch=True, locale='ja-JP')
    pg = c.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    for pat in ['**/googletagmanager.com/**', '**/nasubi-no-oniwa.github.io/**', '**/nasubi-no-oniwa.com/**', '**/ft-red-default-rtdb**']: pg.route(pat, lambda r: r.abort())
    pg.route('**/sakasama-drop-default-rtdb**', handle)
    pg.add_init_script("try{localStorage.setItem('jika_snd','false');localStorage.setItem('jika_lang','\"ja\"')}catch(e){}")
    pg.clock.install(); pg.goto(URL); pg.wait_for_timeout(1200); pg.evaluate(HELP)
    pg.clock.pause_at(pg.evaluate("Date.now()") + 50)
    n = 0; EV = {'key': [], 'tap': [], 'bid': [], 'sold': [], 'nosale': [], 'cert': [], 'cap': []}; fx, fy = 330.0, 650.0; capt = ['', 0, 0]
    def sec(): return n / FPS
    def grab():
        global n
        t, a0, a1 = capt; al = 0 if not t else max(0, min(1, (n - a0) / 6, (a1 - n) / 6))
        pg.evaluate("a => window.__cap(a[0], a[1])", [t, al]); pg.clock.run_for(int((n + 1) * 1000 / FPS) - int(n * 1000 / FPS)); pg.wait_for_timeout(4)
        for k in pg.evaluate("() => window.__q.splice(0)"): EV[k].append(sec())
        pg.screenshot(path='%s/f%04d.jpg' % (OUT, n), type='jpeg', quality=92); n += 1
    def cap(i, dur): capt[0], capt[1], capt[2] = CAP[i], n, n + int(dur * FPS); EV['cap'].append(sec())
    def hold(s):
        for _ in range(int(s * FPS)): grab()
    def move(x, y, fr=7):
        global fx, fy
        sx, sy = fx, fy
        for i in range(1, fr + 1):
            k = i / fr; k = k * k * (3 - 2 * k); fx, fy = sx + (x - sx) * k, sy + (y - sy) * k; pg.evaluate("a => window.__fin(a[0], a[1], 1, 1)", [fx, fy]); grab()
    def tap(sel, fr=8):
        x, y = pg.evaluate("s => window.__ctr(s)", sel); move(x, y, fr)
        pg.evaluate("a => window.__fin(a[0], a[1], 1, .78)", [fx, fy]); pg.evaluate("document.querySelector(%s).click()" % json.dumps(sel)); EV['tap'].append(sec()); grab(); pg.evaluate("a => window.__fin(a[0], a[1], 1, 1)", [fx, fy]); grab()
    def typ(name):
        x, y = pg.evaluate("s => window.__ctr(s)", '#nm'); move(x, y, 8); pg.evaluate("a => window.__fin(a[0], a[1], 0, 1)", [fx, fy])
        for i in range(1, len(name) + 1): pg.evaluate("v => { document.getElementById('nm').value = v; }", name[:i]); EV['key'].append(sec()); hold(.17)
        hold(.25)
    def until(js, lim=14):
        for _ in range(int(lim * FPS)):
            grab()
            if pg.evaluate(js): return
        print('時間切れ', js)
    hide = lambda: pg.evaluate("a => window.__fin(a[0], a[1], 0, 1)", [fx, fy])
    # A：タイトル → 名前を入れる
    cap(0, 2.3); hold(2.3); cap(1, 2.6); typ('山田太郎'); tap('#startBtn'); hide()
    # B：競り
    hold(.9); cap(2, 5.5); until("!document.getElementById('result').hidden")
    # C：証明書
    cap(3, 3.6); hold(3.8)
    # D：もう1人（激安）
    tap('#again', 9); hold(.3); cap(4, 6.2); typ('はると'); tap('#startBtn'); hide(); until("!document.getElementById('result').hidden"); hold(2.6)
    # E：ランキング
    tap('#rkBtn2', 9); cap(5, 4.2); hide(); hold(.3)
    for _ in range(10): pg.wait_for_timeout(50); grab()
    hold(1.3); tap('#rkTabs button[data-t=low]', 9); hide()
    for _ in range(8): pg.wait_for_timeout(50); grab()
    hold(1.7)
    # F：終わりの題字
    capt[0] = ''; EV['end'] = sec(); emb = pg.evaluate("document.getElementById('emb').outerHTML").replace('id="emb"', 'style="width:150px;height:150px"')
    pg.evaluate("h => window.__end(h)", emb + '<div style="font:900 62px/1.2 \'Hiragino Mincho ProN\',\'Noto Serif CJK JP\',serif;letter-spacing:.06em">名前の時価</div><div style="font:800 21px/1.6 \'Hiragino Sans\',\'Noto Sans CJK JP\',sans-serif">あなたの名前、いくらで売れる？</div><div style="margin-top:10px;font:900 20px \'Hiragino Sans\',\'Noto Sans CJK JP\',sans-serif;color:#2b060c;background:#f6e7b8;border-radius:999px;padding:9px 22px;box-shadow:0 0 0 2px #c9a24a">nasubi-no-oniwa.com/jika</div><div style="font:700 15px \'Hiragino Sans\',\'Noto Sans CJK JP\',sans-serif;color:#e9d8ae">無料・登録なし・スマホでそのまま</div>')
    for i in range(int(3.2 * FPS)): pg.evaluate("k => { document.getElementById('pvend').style.opacity = k; }", min(1, i / 10)); grab()
    EV['total'] = sec(); open(OUT + '/timeline.json', 'w').write(json.dumps(EV)); print('frames', n, 'sec', sec(), 'errs', errs[:3]); print({k: (len(v) if isinstance(v, list) else v) for k, v in EV.items()}); b.close()
