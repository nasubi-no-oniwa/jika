// カニの身、詰まってる？のランキングのルールが思ったとおりに動くかを、遊ぶ人と同じ立場（鍵なし）で試す。試したデータは最後に管理者として消す
import { token, api, DBURL } from './fb.mjs';
const B = DBURL + '/kani/';
const req = async (m, p, body) => { const r = await fetch(B + p, { method: m, headers: { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) }); return { s: r.status, t: (await r.text()).slice(0, 160) }; };
const out = []; let bad = 0;
const chk = (name, cond, info) => { out.push((cond ? 'OK ' : 'NG ') + name + (cond ? '' : ' ' + JSON.stringify(info))); if (!cond) bad++; };
const id = 'zzzztest000001', rec = x => Object.assign({ n: 'テスト', g: 345, t: 1, s: 12, ts: { '.sv': 'timestamp' } }, x || {});
let r, fz0 = null;
try {
  r = await req('PUT', 'r/' + id + '.json', rec()); chk('記録を載せられる', r.s === 200, r);
  r = await req('PUT', 'r/' + id + '.json', rec({ g: 900, t: 2 })); chk('すぐには書きかえられない', r.s !== 200, r);
  r = await req('DELETE', 'r/' + id + '.json'); chk('消せない', r.s !== 200, r);
  r = await req('PUT', 'r/zzzztest000002.json', rec({ g: 4001, t: 3 })); chk('400.0gより上は載せられない', r.s !== 200, r);
  r = await req('PUT', 'r/zzzztest000002.json', rec({ g: 900, t: 0 })); chk('かすかすで重すぎる記録は載せられない', r.s !== 200, r);
  r = await req('PUT', 'r/zzzztest000002.json', rec({ g: 700, t: 5 })); chk('はさみは58.0gまで', r.s !== 200, r);
  r = await req('PUT', 'r/zzzztest000002.json', rec({ g: 300.5 })); chk('小数は載せられない', r.s !== 200, r);
  r = await req('PUT', 'r/zzzztest000002.json', rec({ n: 'あ'.repeat(17) })); chk('長すぎる名前は載せられない', r.s !== 200, r);
  r = await req('PUT', 'r/zzzztest000002.json', rec({ ts: 9999999999999 })); chk('時刻をごまかせない', r.s !== 200, r);
  r = await req('PUT', 'r/zzzztest000002.json', rec({ z: 1 })); chk('よけいな中身は入れられない', r.s !== 200, r);
  r = await req('GET', 'r.json?orderBy="g"&limitToLast=3'); chk('重さの順に読める', r.s === 200, r);
  r = await req('GET', 'fuzei.json'); fz0 = JSON.parse(r.t); const n = (fz0 | 0);
  r = await req('PUT', 'fuzei.json', n + 5); chk('風情の回数を一気に増やせない', r.s !== 200, r);
  r = await req('PUT', 'fuzei.json', 0); chk('風情の回数を減らせない', r.s !== 200 || n === 0, r);
} catch (e) { chk('試している途中で止まった', false, String(e)); }
try { const tk = await token(); for (const p of ['/kani/r/' + id, '/kani/r/zzzztest000002']) await api('DELETE', p + '.json', undefined, tk); out.push('試したデータを消しました'); } catch (e) { chk('試したデータを消せなかった', false, String(e)); }
console.log((bad ? '::error::' : '::notice::') + out.join(' ／ '));
if (bad) process.exit(1);
