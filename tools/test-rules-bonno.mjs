// 煩悩108のルールが思ったとおりに動くかを、遊ぶ人と同じ立場（鍵なし）で試す。試したデータは最後に管理者として消す
import { token, api, DBURL } from './fb.mjs';
const B = DBURL + '/bonno/';
const req = async (m, p, body) => { const r = await fetch(B + p, { method: m, headers: { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) }); return { s: r.status, t: (await r.text()).slice(0, 160) }; };
const out = []; let bad = 0;
const chk = (name, cond, info) => { out.push((cond ? 'OK ' : 'NG ') + name + (cond ? '' : ' ' + JSON.stringify(info))); if (!cond) bad++; };
const INC = { '.sv': { increment: 1 } };
let r, base = null;
try {
  const g = await req('GET', 'c/108.json'); base = g.t.trim() === 'null' ? 0 : Number(g.t.trim());
  r = await req('PUT', 'c/108.json', INC); chk('煩悩の数ごとの人数を1増やせる', r.s === 200 && Number(r.t.trim()) === base + 1, r);
  r = await req('PUT', 'c/108.json', 999); chk('一気に増やせない', r.s !== 200, r);
  r = await req('PUT', 'c/108.json', 0); chk('減らせない', r.s !== 200, r);
  r = await req('DELETE', 'c/108.json'); chk('消せない', r.s !== 200, r);
  r = await req('PUT', 'c/109.json', INC); chk('109個は書けない', r.s !== 200, r);
  r = await req('PUT', 'c/abc.json', INC); chk('形がちがうと書けない', r.s !== 200, r);
  r = await req('GET', 'c.json'); chk('全部読める', r.s === 200, r);
  r = await req('GET', 'n.json'); chk('合計を読める', r.s === 200, r);
} catch (e) { chk('試している途中で止まった', false, String(e)); }
try { const tk = await token(); if (base) await api('PUT', '/bonno/c/108.json', JSON.stringify(base), tk); else await api('DELETE', '/bonno/c/108.json', undefined, tk); out.push('試したデータをもとに戻しました'); } catch (e) { chk('試したデータを戻せなかった', false, String(e)); }
console.log((bad ? '::error::' : '::notice::') + out.join(' ／ '));
if (bad) process.exit(1);
