// チンした卵は帰宅するのランキングのルールが思ったとおりに動くかを、遊ぶ人と同じ立場（鍵なし）で試す。試したデータは最後に管理者として消す
import { token, api, DBURL } from './fb.mjs';
const B = DBURL + '/tamago/';
const req = async (m, p, body) => { const r = await fetch(B + p, { method: m, headers: { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) }); return { s: r.status, t: (await r.text()).slice(0, 160) }; };
const out = []; let bad = 0;
const chk = (name, cond, info) => { out.push((cond ? 'OK ' : 'NG ') + name + (cond ? '' : ' ' + JSON.stringify(info))); if (!cond) bad++; };
const id = 'zzzztest000001', id2 = 'zzzztest000002', d = '20000101';
const rec = x => Object.assign({ n: 'テスト', s: 8123, a: 400, p: 600, seed: 12345, t: { '.sv': 'timestamp' }, v: 2 }, x || {});
let r;
try {
  r = await req('PUT', 'scores/' + id + '.json', rec()); chk('記録を載せられる', r.s === 200, r);
  r = await req('PUT', 'scores/' + id + '.json', rec({ s: 9000 })); chk('すぐには書きかえられない', r.s !== 200, r);
  r = await req('PUT', 'scores/' + id + '.json', rec({ s: 5000 })); chk('低い記録で上書きできない', r.s !== 200, r);
  r = await req('DELETE', 'scores/' + id + '.json'); chk('消せない', r.s !== 200, r);
  r = await req('PUT', 'scores/' + id2 + '.json', rec({ s: 60001 })); chk('長すぎる記録は載せられない', r.s !== 200, r);
  r = await req('PUT', 'scores/' + id2 + '.json', rec({ n: 'あ'.repeat(13) })); chk('長すぎる名前は載せられない', r.s !== 200, r);
  r = await req('PUT', 'scores/' + id2 + '.json', rec({ t: 9999999999999 })); chk('時刻をごまかせない', r.s !== 200, r);
  r = await req('PUT', 'scores/' + id2 + '.json', rec({ z: 1 })); chk('よけいな中身は入れられない', r.s !== 200, r);
  r = await req('PUT', 'scores/short.json', rec()); chk('番号の形がちがうと載せられない', r.s !== 200, r);
  r = await req('PUT', 'day/' + d + '/' + id + '.json', rec()); chk('今日の記録を載せられる', r.s === 200, r);
  r = await req('PUT', 'nage/' + id + '.json', { t: { '.sv': 'timestamp' } }); chk('しまった人を数えられる', r.s === 200, r);
  r = await req('PUT', 'nage/' + id + '.json', { t: { '.sv': 'timestamp' } }); chk('しまった人は1回だけ', r.s !== 200, r);
  r = await req('PUT', 'dnage/' + d + '/' + id + '.json', { t: { '.sv': 'timestamp' } }); chk('今日のしまった人を数えられる', r.s === 200, r);
  r = await req('PUT', 'hidden/' + id + '.json', true); chk('かくす印は書けない', r.s !== 200, r);
  r = await req('GET', 'scores.json?orderBy="s"&limitToLast=3'); chk('点数の順に読める', r.s === 200, r);
} catch (e) { chk('試している途中で止まった', false, String(e)); }
try { const tk = await token(); for (const p of ['/tamago/scores/' + id, '/tamago/scores/' + id2, '/tamago/day/' + d, '/tamago/nage/' + id, '/tamago/dnage/' + d]) await api('DELETE', p + '.json', undefined, tk); out.push('試したデータを消しました'); } catch (e) { chk('試したデータを消せなかった', false, String(e)); }
console.log((bad ? '::error::' : '::notice::') + out.join(' ／ '));
if (bad) process.exit(1);
