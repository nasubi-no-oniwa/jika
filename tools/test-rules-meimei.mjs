// 命名のランキングのルールが思ったとおりに動くかを、遊ぶ人と同じ立場（鍵なし）で試す。試したデータは最後に管理者として消す
import { token, api, DBURL } from './fb.mjs';
const B = DBURL + '/meimei/';
const req = async (m, p, body) => { const r = await fetch(B + p, { method: m, headers: { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) }); return { s: r.status, t: (await r.text()).slice(0, 160) }; };
const out = []; let bad = 0;
const chk = (name, cond, info) => { out.push((cond ? 'OK ' : 'NG ') + name + (cond ? '' : ' ' + JSON.stringify(info))); if (!cond) bad++; };
const id = 'zzzztest000001', rec = x => Object.assign({ n: 'テスト', s: 600, j: 100, i: 100, m: 100, k: 100, p: 100, l: 100, ts: { '.sv': 'timestamp' } }, x || {});
let r;
try {
  r = await req('PUT', 'n/' + id + '.json', rec()); chk('名前と素の点を載せられる', r.s === 200, r);
  r = await req('PUT', 'n/' + id + '.json', rec({ j: 120, s: 620 })); chk('一度載せた名前は書きかえられない', r.s !== 200, r);
  r = await req('DELETE', 'n/' + id + '.json'); chk('消せない', r.s !== 200, r);
  r = await req('PUT', 'n/zzzztest000002.json', rec({ j: 301, s: 801 })); chk('300点より上は載せられない', r.s !== 200, r);
  r = await req('PUT', 'n/zzzztest000002.json', rec({ s: 700 })); chk('合計が合わないと載せられない', r.s !== 200, r);
  r = await req('PUT', 'n/zzzztest000002.json', rec({ j: 10.5, s: 510.5 })); chk('小数は載せられない', r.s !== 200, r);
  r = await req('PUT', 'n/zzzztest000002.json', rec({ n: 'あ'.repeat(17) })); chk('長すぎる名前は載せられない', r.s !== 200, r);
  r = await req('PUT', 'n/zzzztest000002.json', rec({ ts: 9999999999999 })); chk('時刻をごまかせない', r.s !== 200, r);
  r = await req('PUT', 'n/zzzztest000002.json', rec({ z: 1 })); chk('よけいな中身は入れられない', r.s !== 200, r);
  r = await req('PUT', 'n/short.json', rec()); chk('番号の形がちがうと載せられない', r.s !== 200, r);
  for (const k of ['s', 'j', 'i', 'm', 'k', 'p', 'l']) { r = await req('GET', 'n.json?orderBy="' + k + '"&limitToLast=3'); chk(k + ' の順に読める', r.s === 200, r); }
} catch (e) { chk('試している途中で止まった', false, String(e)); }
try { const tk = await token(); for (const p of ['/meimei/n/' + id, '/meimei/n/zzzztest000002']) await api('DELETE', p + '.json', undefined, tk); out.push('試したデータを消しました'); } catch (e) { chk('試したデータを消せなかった', false, String(e)); }
console.log((bad ? '::error::' : '::notice::') + out.join(' ／ '));
if (bad) process.exit(1);
