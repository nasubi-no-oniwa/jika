// 踊り出すココロ：リクエスト箱の自動チェック（15分ごと）と、全サイトの毎日の確認（--daily）。Claude は使わない。
// リクエスト：形・危ないサイトの一覧（成人・ギャンブル・マルウェア）・ことば・ログイン画面・開けるか・重複を見て、
//   世界の人気サイト一覧（Tranco 上位100万）に入っていれば自動で追加（順位でレアリティ）。入っていなければ保留（管理画面で追加・却下）。
// 毎日：全サイトを開いて、3日続けて開けない・危ない一覧に入った・危ないことばが題名に出た、のどれかで止める（off）。題名が変わったら記録だけ残す。
import fs from 'fs';
import { token, api } from './fb.mjs';
const DAILY = process.argv.includes('--daily');
const tk = await token();
const enc = p => p.split('/').map(encodeURIComponent).join('/');
const get = async p => JSON.parse(await api('GET', '/odoru/' + enc(p) + '.json', undefined, tk));
const patch = (p, o) => api('PATCH', '/odoru/' + enc(p) + '.json', o, tk);
const put = (p, o) => api('PUT', '/odoru/' + enc(p) + '.json', o, tk);
const del = p => api('DELETE', '/odoru/' + enc(p) + '.json', undefined, tk);
const now = Date.now();
const sid = u => { let h = 5381; for (const ch of u) h = (Math.imul(h, 33) ^ ch.codePointAt(0)) >>> 0; return h.toString(36); };
const key = await get('key');
const ADM = key ? 'adm/' + key : 'admx';   // 合言葉がまだなら、だれも読めない場所に記録する

// ---------- 一覧を読む ----------
const hostsOf = f => { const s = new Set(); if (!f || !fs.existsSync(f)) return s; for (const ln of fs.readFileSync(f, 'utf8').split('\n')) { const m = ln.trim().match(/^(?:0\.0\.0\.0|127\.0\.0\.1)\s+([^\s#]+)/); if (m && m[1] !== 'localhost' && m[1].includes('.')) s.add(m[1].toLowerCase()); } return s; };
const BLOCK = hostsOf(process.env.BLOCK_HOSTS), MAL = hostsOf(process.env.MAL_HOSTS);
const RANK = new Map();
if (process.env.TRANCO && fs.existsSync(process.env.TRANCO)) for (const ln of fs.readFileSync(process.env.TRANCO, 'utf8').split('\n')) { const i = ln.indexOf(','); if (i > 0) RANK.set(ln.slice(i + 1).trim().toLowerCase(), +ln.slice(0, i)); }
console.log('一覧：成人・ギャンブル', BLOCK.size, '／マルウェア', MAL.size, '／人気サイト', RANK.size);
if (BLOCK.size < 1000 || RANK.size < 100000) { console.log('::error::一覧が読めていないので、今回は何もしません'); process.exit(1); }
const parents = h => { const p = h.split('.'), o = []; for (let i = 0; i < p.length - 1; i++) o.push(p.slice(i).join('.')); return o; };
const blocked = h => parents(h).some(x => BLOCK.has(x) || MAL.has(x));
const rankOf = h => { let best = 0; for (const x of parents(h)) { const r = RANK.get(x); if (r && (!best || r < best)) best = r; } return best; };
const rarity = rk => !rk ? 3 : rk <= 1000 ? 0 : rk <= 10000 ? 1 : rk <= 100000 ? 2 : 3;
const BAD = /(porn|xxx|hentai|nude|nsfw|onlyfans|camgirl|escort|\bsex|sex\b|casino|poker|slots?\b|betting|\bbet\b|bet\d|gambl|bookmaker|lottery|pachinko|pachislot|パチンコ|パチスロ|スロット|カジノ|ギャンブル|競馬予想|エロ|アダルト|風俗|出会い系|無修正|av女優|成人向け|18禁)/i;
const norm = u => { try { const x = new URL(u); return (x.hostname.replace(/^www\./, '') + x.pathname.replace(/\/+$/, '')).toLowerCase(); } catch (e) { return ''; } };

// ---------- ページを開く ----------
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
async function open(u) {
  const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 15000);
  try {
    const r = await fetch(u, { redirect: 'follow', signal: ac.signal, headers: { 'User-Agent': UA, 'Accept': 'text/html,*/*', 'Accept-Language': 'ja,en;q=0.8' } });
    const buf = Buffer.from(await r.arrayBuffer()).subarray(0, 600000);
    let cs = ((r.headers.get('content-type') || '').match(/charset=([\w-]+)/i) || [])[1];
    if (!cs) cs = (buf.toString('latin1').match(/<meta[^>]+charset=["']?([\w-]+)/i) || [])[1] || 'utf-8';
    let html; try { html = new TextDecoder(cs.toLowerCase().replace('x-sjis', 'shift_jis')).decode(buf); } catch (e) { html = buf.toString('utf8'); }
    const dec = s => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&#(\d+);/g, (m, n) => String.fromCodePoint(+n)).replace(/\s+/g, ' ').trim();
    const title = dec((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '');
    const desc = dec((html.match(/<meta[^>]+(?:name|property)=["'](?:og:)?description["'][^>]*content=["']([^"']*)/i) || html.match(/<meta[^>]+content=["']([^"']*)["'][^>]*(?:name|property)=["'](?:og:)?description/i) || [])[1] || '');
    const pw = /<input[^>]+type=["']?password/i.test(html);
    return { ok: r.ok, status: r.status, final: r.url, title, desc, pw };
  } catch (e) { return { ok: false, status: 0, err: String(e && e.cause && e.cause.code || e.name || e) }; }
  finally { clearTimeout(tm); }
}
const deadish = o => o.status === 404 || o.status === 410 || (o.status === 0 && /ENOTFOUND|ECONNREFUSED|EAI_AGAIN|CERT|ERR_TLS|UNABLE_TO_VERIFY/i.test(o.err || ''));
const shortName = t => { t = (t || '').split(/\s[|｜\-–—:：]\s|｜|\s\|\s/)[0].trim(); return t.length > 40 ? t.slice(0, 39) + '…' : t; };

// ---------- 組みこみのサイトと、追加ずみ ----------
const SITES = await fetch('https://nasubi-no-oniwa.com/odoru/sites.json', { headers: { 'User-Agent': UA } }).then(r => r.json()).catch(() => []);
if (!SITES.length) { console.log('::error::組みこみのサイト一覧が読めません'); process.exit(1); }
const ADD = (await get('add')) || {};
const known = new Set([...SITES.map(s => norm(s.u)), ...Object.values(ADD).map(s => norm(s.u))]);

async function addSite(qid, u, o, rk, by) {
  const s = sid(u), r = rarity(rk);
  const n = shortName(o && o.title) || new URL(u).hostname.replace(/^www\./, '');
  const d = (o && o.desc || '').slice(0, 60);
  await put('add/' + s, { u, n, r, d, ts: now });
  ADD[s] = { u, n, r }; known.add(norm(u));
  await put('st/' + qid, { s: 'add', m: by, t: now });
  return { s, r, n };
}

if (!DAILY) {
  // ---------- 管理画面からの操作 ----------
  const act = key ? (await get(ADM + '/act')) || {} : {};
  for (const [id, v] of Object.entries(act)) {
    try {
      if (id.startsWith('s_')) {
        const s = id.slice(2);
        if (v === 'off') { await put('off/' + s, 1); await put(ADM + '/offr/' + s, { m: 'admin', t: now }); }
        if (v === 'on') { await del('off/' + s); await del(ADM + '/offr/' + s); }
        console.log('サイト', s, v);
      } else {
        const lg = await get(ADM + '/log/' + id);
        if (lg && (lg.s === 'hold' || lg.s === 'ng') && v === 'ok') { const a = await addSite(id, lg.u, { title: lg.n, desc: lg.d }, lg.rank || 0, 'admin'); await patch(ADM + '/log/' + id, { s: 'add', m: 'admin', r: a.r, t: now }); console.log('追加（管理画面）', lg.u); }
        if (lg && lg.s !== 'add' && v === 'ng') { await put('st/' + id, { s: 'ng', m: 'admin', t: now }); await patch(ADM + '/log/' + id, { s: 'ng', m: 'admin', t: now }); console.log('却下（管理画面）', lg.u); }
        if (lg && lg.s === 'add' && v === 'ng') { const s = sid(lg.u); await del('add/' + s); await put('st/' + id, { s: 'ng', m: 'admin', t: now }); await patch(ADM + '/log/' + id, { s: 'ng', m: 'admin', t: now }); console.log('追加を取り消し', lg.u); }
      }
    } catch (e) { console.log('::warning::操作の失敗', id, e.message); }
    await del(ADM + '/act/' + id);
  }

  // ---------- リクエストを見る ----------
  const q = (await get('q')) || {};
  const ids = Object.keys(q).sort((a, b) => (q[a].ts || 0) - (q[b].ts || 0)).slice(0, 60);
  console.log('新しいリクエスト', ids.length, '件');
  for (const id of ids) {
    const u0 = String(q[id].u || '');
    let res = { s: 'ng', m: 'bad' }, o = null, rk = 0, u = u0;
    try {
      const x = new URL(u0);
      if (!/^https?:$/.test(x.protocol) || x.username || x.password || /^\d+\.\d+\.\d+\.\d+$/.test(x.hostname) || !x.hostname.includes('.') || x.port) throw 0;
      x.hash = ''; u = x.href;
      const h = x.hostname.toLowerCase();
      if (known.has(norm(u)) || known.has(norm(x.origin + '/'))) res = { s: 'ng', m: 'dup' };
      else if (blocked(h)) res = { s: 'ng', m: 'block' };
      else if (BAD.test(h) || BAD.test(decodeURIComponent(x.pathname))) res = { s: 'ng', m: 'word' };
      else {
        o = await open(u);
        const fh = o.final ? new URL(o.final).hostname.toLowerCase() : h;
        rk = rankOf(h) || rankOf(fh);
        if (o.final && blocked(fh)) res = { s: 'ng', m: 'block' };
        else if (BAD.test(o.title) || BAD.test(o.desc)) res = { s: 'ng', m: 'word' };
        else if (deadish(o)) res = { s: 'ng', m: 'dead' };
        else if (o.pw && (/log ?in|sign ?in|ログイン|サインイン|登入|로그인/i.test(o.title) || /\/(login|signin|sign_in|accounts?)\b/i.test(o.final || ''))) res = { s: 'ng', m: 'login' };
        else if (rk && (o.ok || [401, 403, 429, 503].includes(o.status))) res = { s: 'add', m: 'rank' };
        else res = { s: 'hold', m: o.ok ? 'norank' : 'noopen' };
      }
    } catch (e) { res = { s: 'ng', m: 'bad' }; }
    let r = null, n = o ? shortName(o.title) : '';
    if (res.s === 'add') { const a = await addSite(id, u, o, rk, 'rank'); r = a.r; n = a.n; }
    else await put('st/' + id, { s: res.s, m: res.m, t: now });
    if (key) await put(ADM + '/log/' + id, { u, s: res.s, m: res.m, n: n || '', d: (o && o.desc || '').slice(0, 60), rank: rk || 0, r: r == null ? (res.s === 'hold' ? 3 : -1) : r, t: now });
    await del('q/' + id);
    console.log(res.s, res.m, rk || '-', u);
  }
} else {
  // ---------- 毎日：全サイトを確かめる ----------
  const OFF = (await get('off')) || {}, OFFR = key ? (await get(ADM + '/offr')) || {} : {}, CHK = key ? (await get(ADM + '/chk')) || {} : {};
  const all = [...SITES.map(s => ({ u: s.u, s: sid(s.u) })), ...Object.entries(ADD).map(([s, v]) => ({ u: v.u, s }))];
  let i = 0, nOff = 0, nOn = 0, nChg = 0;
  const work = async () => {
    while (i < all.length) {
      const it = all[i++], c = CHK[it.s] || { f: 0, t: '' };
      const h = new URL(it.u).hostname.toLowerCase();
      let why = '';
      if (blocked(h)) why = 'block';
      const o = await open(it.u);
      if (!why && o.final && blocked(new URL(o.final).hostname.toLowerCase())) why = 'block';
      if (BAD.test(o.title) || BAD.test(o.desc)) c.warn = { m: 'word', title: o.title.slice(0, 120), t: now }; else delete c.warn;   // ことばは記録だけ（止めるのは管理画面から）
      if (deadish(o)) c.f = (c.f || 0) + 1; else if (o.ok) c.f = 0;
      if (!why && c.f >= 3) why = 'dead';
      if (o.ok && o.title) { if (c.t && c.t !== o.title) { c.chg = { from: c.t, to: o.title, t: now }; nChg++; } c.t = o.title.slice(0, 120); }
      c.st = o.status; c.at = now; CHK[it.s] = c;
      if (why && !OFF[it.s]) { OFF[it.s] = 1; OFFR[it.s] = { m: why, t: now, u: it.u, by: 'auto' }; nOff++; console.log('止めた', why, it.u); }
      if (!why && OFF[it.s] && OFFR[it.s] && OFFR[it.s].by === 'auto' && OFFR[it.s].m === 'dead' && o.ok) { delete OFF[it.s]; delete OFFR[it.s]; nOn++; console.log('もどした', it.u); }
    }
  };
  await Promise.all(Array.from({ length: 16 }, work));
  await put('off', OFF);
  if (key) { await put(ADM + '/offr', OFFR); await put(ADM + '/chk', CHK); await put(ADM + '/daily', { t: now, n: all.length, off: nOff, on: nOn, chg: nChg }); }
  console.log('確認', all.length, '件／止めた', nOff, '／もどした', nOn, '／題名が変わった', nChg);
}
