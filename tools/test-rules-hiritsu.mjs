// 七三斬りのランキングのルールが思ったとおりに動くかを、遊ぶ人と同じ立場（鍵なし）で試す。試したデータは最後に管理者として消す
import { token, api, DBURL } from './fb.mjs';
const B = DBURL + '/hiritsu/';
const req = async (m, p, body) => { const r = await fetch(B + p, { method: m, headers: { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) }); return { s: r.status, t: (await r.text()).slice(0, 160) }; };
const out = []; let bad = 0;
const chk = (name, cond, info) => { out.push((cond ? 'OK ' : 'NG ') + name + (cond ? '' : ' ' + JSON.stringify(info))); if (!cond) bad++; };
const wait = ms => new Promise(r => setTimeout(r, ms));
const id = 'zzzztest000001', id2 = 'zzzztest000002', rec = x => Object.assign({ n: 'テスト', s: 10, e: 120, k: 2, ts: { '.sv': 'timestamp' } }, x || {});
let r;
try {
  for (const m of ['a', 'b']) {
    r = await req('PUT', 'r' + m + '/' + id + '.json', rec()); chk(m + ' 始める前は載せられない', r.s !== 200, r);
    r = await req('PUT', 'p' + m + '/' + id + '.json', { '.sv': 'timestamp' }); chk(m + ' 始めた時刻を書ける', r.s === 200, r);
    r = await req('PUT', 'p' + m + '/' + id + '.json', 123); chk(m + ' 始めた時刻をごまかせない', r.s !== 200, r);
    r = await req('GET', 'p' + m + '/' + id + '.json'); chk(m + ' 始めた時刻は読めない', r.s !== 200, r);
    await wait(2000);
    r = await req('PUT', 'r' + m + '/' + id + '.json', rec({ s: 400 })); chk(m + ' かかった時間に入らない数は載せられない', r.s !== 200, r);
    r = await req('PUT', 'r' + m + '/' + id + '.json', rec({ k: 11 })); chk(m + ' 会心が斬った数より多いのはだめ', r.s !== 200, r);
    r = await req('PUT', 'r' + m + '/' + id + '.json', rec()); chk(m + ' 記録を載せられる', r.s === 200, r);
    r = await req('PUT', 'r' + m + '/' + id + '.json', rec({ s: 12 })); chk(m + ' すぐには書きかえられない', r.s !== 200, r);
    r = await req('PUT', 'r' + m + '/' + id + '.json', rec({ s: 5 })); chk(m + ' 低い記録で上書きできない', r.s !== 200, r);
    r = await req('DELETE', 'r' + m + '/' + id + '.json'); chk(m + ' 消せない', r.s !== 200, r);
    r = await req('PUT', 'r' + m + '/' + id + '.json', rec({ n: 'あ'.repeat(17) })); chk(m + ' 長すぎる名前は載せられない', r.s !== 200, r);
    r = await req('PUT', 'r' + m + '/' + id + '.json', rec({ z: 1 })); chk(m + ' よけいな中身は入れられない', r.s !== 200, r);
    r = await req('PUT', 'r' + m + '/' + id + '.json', rec({ e: 600 })); chk(m + ' ずれが大きすぎる記録は入れられない', r.s !== 200, r);
    r = await req('PUT', 'r' + m + '/' + id2 + '.json', rec()); chk(m + ' 始めていない人は載せられない', r.s !== 200, r);
    r = await req('GET', 'r' + m + '.json?orderBy="s"&limitToLast=3'); chk(m + ' 数の順に読める', r.s === 200, r);
  }
} catch (e) { chk('試している途中で止まった', false, String(e)); }
try { const tk = await token(); for (const m of ['a', 'b']) for (const p of ['/hiritsu/r' + m + '/' + id, '/hiritsu/p' + m + '/' + id, '/hiritsu/r' + m + '/' + id2]) await api('DELETE', p + '.json', undefined, tk); out.push('試したデータを消しました'); } catch (e) { chk('試したデータを消せなかった', false, String(e)); }
console.log((bad ? '::error::' : '::notice::') + out.join(' ／ '));
if (bad) process.exit(1);
