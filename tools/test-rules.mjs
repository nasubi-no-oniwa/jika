// ルールが思ったとおりに動くかを、遊ぶ人と同じ立場（鍵なし）で試す。試したデータは最後に管理者として消す。（ルールの反映が終わってから動かすこと）
import { token, api, DBURL } from './fb.mjs';
const B = DBURL + '/jika/';
const req = async (m, p, body) => { const r = await fetch(B + p, { method: m, headers: { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) }); return { s: r.status, t: (await r.text()).slice(0, 160) }; };
const out = []; let bad = 0;
const chk = (name, cond, info) => { out.push((cond ? 'OK ' : 'NG ') + name + (cond ? '' : ' ' + JSON.stringify(info))); if (!cond) bad++; };
const id = 'zzzztest000001', TS = { '.sv': 'timestamp' }, INC = { '.sv': { increment: 1 } };
let r, c0 = null;
try {
  try { const tk0 = await token(); c0 = JSON.parse(await api('GET', '/jika/c.json', undefined, tk0)); } catch (e) { }
  r = await req('PUT', 'n/' + id + '.json', { n: 'テスト', b: 12345, ts: TS }); chk('名前を載せられる', r.s === 200, r);
  r = await req('PUT', 'n/' + id + '.json', { n: 'テスト', b: 99999, ts: TS }); chk('載った名前は書きかえられない', r.s !== 200, r);
  r = await req('PUT', 'n/' + id + '/b.json', 999); chk('額だけの書きかえもできない', r.s !== 200, r);
  r = await req('DELETE', 'n/' + id + '.json'); chk('名前は消せない', r.s !== 200, r);
  r = await req('PUT', 'n/zzzztest000002.json', { n: 'テスト', b: 1.5, ts: TS }); chk('小数の額は載せられない', r.s !== 200, r);
  r = await req('PUT', 'n/zzzztest000003.json', { n: 'テスト', b: 9e18, ts: TS }); chk('大きすぎる額は載せられない', r.s !== 200, r);
  r = await req('PUT', 'n/zzzztest000004.json', { n: 'あ'.repeat(17), b: 1, ts: TS }); chk('長すぎる名前は載せられない', r.s !== 200, r);
  r = await req('PUT', 'n/zzzztest000005.json', { n: 'テスト', b: 1, ts: TS, z: 1 }); chk('よけいな中身は入れられない', r.s !== 200, r);
  r = await req('PUT', 'n/short.json', { n: 'テスト', b: 1, ts: TS }); chk('番号の形がちがうと載せられない', r.s !== 200, r);
  r = await req('PUT', 'n/zzzztest000006.json', { n: 'テスト', b: 0, ts: TS }); chk('0の額は載せられる', r.s === 200, r);
  r = await req('GET', 'n.json?orderBy="b"&limitToLast=5'); chk('高い順に読める', r.s === 200, r);
  r = await req('GET', 'n.json?orderBy="b"&limitToFirst=5'); chk('安い順に読める', r.s === 200, r);
  r = await req('PUT', 'c.json', INC); chk('出品の数を1増やせる', r.s === 200, r);
  r = await req('PUT', 'c.json', 100000); chk('数を好きな数にはできない', r.s !== 200, r);
  r = await req('GET', 'c.json'); chk('数を読める', r.s === 200, r);
} catch (e) { chk('試している途中で止まった', false, String(e)); }
try { const tk = await token(); for (const p of ['/jika/n/' + id, '/jika/n/zzzztest000006']) await api('DELETE', p + '.json', undefined, tk); if (c0 == null) await api('DELETE', '/jika/c.json', undefined, tk); else await api('PUT', '/jika/c.json', JSON.stringify(c0), tk); const left = await api('GET', '/jika.json?shallow=true', undefined, tk); out.push('片づけ後の中身：' + left.slice(0, 120)); } catch (e) { out.push('片づけで止まった：' + String(e).slice(0, 120)); bad++; }
console.log((bad ? '::error::' : '::notice::') + out.join(' ／ '));
if (bad) process.exit(1);
