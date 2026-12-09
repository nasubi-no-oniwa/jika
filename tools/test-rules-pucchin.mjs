// プッチンプリンのあれのランキングのルールが思ったとおりに動くかを、遊ぶ人と同じ立場（鍵なし）で試す。試したデータは最後に管理者として消す
import { token, api, DBURL } from './fb.mjs';
const B = DBURL + '/pucchin/';
const req = async (m, p, body) => { const r = await fetch(B + p, { method: m, headers: { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) }); return { s: r.status, t: (await r.text()).slice(0, 160) }; };
const out = []; let bad = 0;
const chk = (name, cond, info) => { out.push((cond ? 'OK ' : 'NG ') + name + (cond ? '' : ' ' + JSON.stringify(info))); if (!cond) bad++; };
const wait = ms => new Promise(r => setTimeout(r, ms));
const id = 'zzzztest000001', id2 = 'zzzztest000002', rec = x => Object.assign({ n: 'テスト', s: 150, ts: { '.sv': 'timestamp' } }, x || {});
let r;
try {
  r = await req('PUT', 'r/' + id + '.json', rec()); chk('始める前は載せられない', r.s !== 200, r);
  r = await req('PUT', 'p/' + id + '.json', { '.sv': 'timestamp' }); chk('始めた時刻を書ける', r.s === 200, r);
  r = await req('PUT', 'p/' + id + '.json', 123); chk('始めた時刻をごまかせない', r.s !== 200, r);
  r = await req('GET', 'p/' + id + '.json'); chk('始めた時刻は読めない', r.s !== 200, r);
  await wait(2000);
  r = await req('PUT', 'r/' + id + '.json', rec({ s: 60000 })); chk('かかった時間より長い秒数は載せられない', r.s !== 200, r);
  r = await req('PUT', 'r/' + id + '.json', rec()); chk('記録を載せられる', r.s === 200, r);
  r = await req('PUT', 'r/' + id + '.json', rec({ s: 160 })); chk('すぐには書きかえられない', r.s !== 200, r);
  r = await req('PUT', 'r/' + id + '.json', rec({ s: 100 })); chk('低い記録で上書きできない', r.s !== 200, r);
  r = await req('DELETE', 'r/' + id + '.json'); chk('消せない', r.s !== 200, r);
  r = await req('PUT', 'r/' + id + '.json', rec({ n: 'あ'.repeat(17) })); chk('長すぎる名前は載せられない', r.s !== 200, r);
  r = await req('PUT', 'r/' + id + '.json', rec({ z: 1 })); chk('よけいな中身は入れられない', r.s !== 200, r);
  r = await req('PUT', 'sv/' + id + '.json', rec({ s: 100 })); chk('生き残りに載せられる', r.s === 200, r);
  r = await req('PUT', 'sv/' + id + '.json', rec({ s: 120 })); chk('生き残りは1回だけ', r.s !== 200, r);
  r = await req('PUT', 'sv/' + id2 + '.json', rec({ s: 100 })); chk('始めていない人は生き残りに載せられない', r.s !== 200, r);
  r = await req('GET', 'r.json?orderBy="s"&limitToLast=3'); chk('秒数の順に読める', r.s === 200, r);
  r = await req('GET', 'sv.json?shallow=true'); chk('生き残りの数を読める', r.s === 200, r);
} catch (e) { chk('試している途中で止まった', false, String(e)); }
try { const tk = await token(); for (const p of ['/pucchin/r/' + id, '/pucchin/p/' + id, '/pucchin/sv/' + id, '/pucchin/sv/' + id2]) await api('DELETE', p + '.json', undefined, tk); out.push('試したデータを消しました'); } catch (e) { chk('試したデータを消せなかった', false, String(e)); }
console.log((bad ? '::error::' : '::notice::') + out.join(' ／ '));
if (bad) process.exit(1);
