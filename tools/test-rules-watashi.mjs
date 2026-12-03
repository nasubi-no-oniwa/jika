// 私の今年のルールが思ったとおりに動くかを、遊ぶ人と同じ立場（鍵なし）で試す。試したデータは最後に管理者として消す
import { token, api, DBURL } from './fb.mjs';
const B = DBURL + '/watashi/';
const req = async (m, p, body) => { const r = await fetch(B + p, { method: m, headers: { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) }); return { s: r.status, t: (await r.text()).slice(0, 160) }; };
const out = []; let bad = 0;
const chk = (name, cond, info) => { out.push((cond ? 'OK ' : 'NG ') + name + (cond ? '' : ' ' + JSON.stringify(info))); if (!cond) bad++; };
const INC = { '.sv': { increment: 1 } }, k = 'fffff';
let r;
try {
  r = await req('PUT', 'c/' + k + '.json', INC); chk('字の数を1増やせる', r.s === 200 && r.t.trim() === '1', r);
  r = await req('PUT', 'c/' + k + '.json', INC); chk('もう1増やせる', r.s === 200 && r.t.trim() === '2', r);
  r = await req('PUT', 'c/' + k + '.json', 50); chk('一気に増やせない', r.s !== 200, r);
  r = await req('PUT', 'c/' + k + '.json', 1); chk('減らせない', r.s !== 200, r);
  r = await req('DELETE', 'c/' + k + '.json'); chk('消せない', r.s !== 200, r);
  r = await req('PUT', 'c/zz.json', INC); chk('字の番号の形がちがうと書けない', r.s !== 200, r);
  r = await req('GET', 'c.json?orderBy="$value"&limitToLast=10'); chk('多い順に読める', r.s === 200, r);
  r = await req('GET', 'n.json'); chk('診断の回数を読める', r.s === 200, r);
} catch (e) { chk('試している途中で止まった', false, String(e)); }
try { const tk = await token(); await api('DELETE', '/watashi/c/' + k + '.json', undefined, tk); out.push('試したデータを消しました'); } catch (e) { chk('試したデータを消せなかった', false, String(e)); }
console.log((bad ? '::error::' : '::notice::') + out.join(' ／ '));
if (bad) process.exit(1);
