// 力を見せつけろ！のランキングのルールが思ったとおりに動くかを、遊ぶ人と同じ立場（鍵なし）で試す。試したデータは最後に管理者として消す
import { token, api, DBURL } from './fb.mjs';
const B = DBURL + '/sentoryoku/';
const req = async (m, p, body) => { const r = await fetch(B + p, { method: m, headers: { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) }); return { s: r.status, t: (await r.text()).slice(0, 160) }; };
const out = []; let bad = 0;
const chk = (name, cond, info) => { out.push((cond ? 'OK ' : 'NG ') + name + (cond ? '' : ' ' + JSON.stringify(info))); if (!cond) bad++; };
const id = 'zzzztest000001', rec = x => Object.assign({ n: 'テスト', b: 530000, ts: { '.sv': 'timestamp' } }, x || {});
let r;
try {
  r = await req('PUT', 'n/' + id + '.json', rec()); chk('記録を載せられる', r.s === 200, r);
  r = await req('PUT', 'n/' + id + '.json', rec({ b: 9 })); chk('書きかえられない', r.s !== 200, r);
  r = await req('DELETE', 'n/' + id + '.json'); chk('消せない', r.s !== 200, r);
  r = await req('PUT', 'n/zzzztest000002.json', rec({ b: 2147483648 })); chk('計測不可は載せられる', r.s === 200, r);
  r = await req('PUT', 'n/zzzztest000003.json', rec({ b: 2147483649 })); chk('上限より上は載せられない', r.s !== 200, r);
  r = await req('PUT', 'n/zzzztest000003.json', rec({ b: 0 })); chk('0は載せられない', r.s !== 200, r);
  r = await req('PUT', 'n/zzzztest000003.json', rec({ b: 5.5 })); chk('小数は載せられない', r.s !== 200, r);
  r = await req('PUT', 'n/zzzztest000003.json', rec({ n: 'あ'.repeat(17) })); chk('長すぎる名前は載せられない', r.s !== 200, r);
  r = await req('PUT', 'n/zzzztest000003.json', rec({ ts: 9999999999999 })); chk('時刻をごまかせない', r.s !== 200, r);
  r = await req('PUT', 'n/zzzztest000003.json', rec({ z: 1 })); chk('よけいな中身は入れられない', r.s !== 200, r);
  r = await req('PUT', 'n/short.json', rec()); chk('番号の形がちがうと載せられない', r.s !== 200, r);
  r = await req('GET', 'n.json?orderBy="b"&limitToLast=3'); chk('強さの順に読める', r.s === 200, r);
} catch (e) { chk('試している途中で止まった', false, String(e)); }
try { const tk = await token(); for (const p of ['/sentoryoku/n/' + id, '/sentoryoku/n/zzzztest000002', '/sentoryoku/n/zzzztest000003']) await api('DELETE', p + '.json', undefined, tk); out.push('試したデータを消しました'); } catch (e) { chk('試したデータを消せなかった', false, String(e)); }
console.log((bad ? '::error::' : '::notice::') + out.join(' ／ '));
if (bad) process.exit(1);
