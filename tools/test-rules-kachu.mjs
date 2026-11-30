// 火中の栗のランキングのルールが思ったとおりに動くかを、遊ぶ人と同じ立場（鍵なし）で試す。試したデータは最後に管理者として消す
import { token, api, DBURL } from './fb.mjs';
const B = DBURL + '/kachu/';
const req = async (m, p, body) => { const r = await fetch(B + p, { method: m, headers: { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) }); return { s: r.status, t: (await r.text()).slice(0, 160) }; };
const out = []; let bad = 0;
const chk = (name, cond, info) => { out.push((cond ? 'OK ' : 'NG ') + name + (cond ? '' : ' ' + JSON.stringify(info))); if (!cond) bad++; };
const id = 'zzzztest000001', TS = { '.sv': 'timestamp' }, rec = (k, x) => Object.assign({ n: 'テスト', k, s: 0, lv: 3, g: '大技「テスト」', b: 'W1tbIm9yYiJd_-x', at: TS }, x || {});
let r;
try {
  r = await req('PUT', 'r/' + id + '.json', { st: TS }); chk('走り始めの時刻を書ける', r.s === 200, r);
  r = await req('PUT', 'r/zzzztest000002.json', { st: 123 }); chk('走り始めの時刻をごまかせない', r.s !== 200, r);
  r = await req('PUT', 'n/' + id + '.json', rec(50)); chk('記録を載せられる', r.s === 200, r);
  r = await req('PUT', 'n/zzzztest000003.json', rec(5000)); chk('時間のわりに多すぎる数は載せられない', r.s !== 200, r);
  r = await req('PUT', 'n/zzzztest000003.json', rec(5, { lv: 500 })); chk('倒した数のわりに高すぎるレベルは載せられない', r.s !== 200, r);
  r = await req('PUT', 'n/zzzztest000003.json', rec(5, { at: 1000 })); chk('記録の時刻をごまかせない', r.s !== 200, r);
  r = await req('PUT', 'n/zzzztest000003.json', rec(5, { s: 9000 })); chk('長すぎる時間は載せられない', r.s !== 200, r);
  if (Date.now() >= 1796036400000) { r = await req('PUT', 'n/zzzztest000003.json', rec(5, { s: 60 })); chk('走り始めより長い時間は載せられない', r.s !== 200, r); r = await req('PUT', 'n/zzzztest000004.json', rec(5)); chk('走り始めの時刻がない記録は載せられない', r.s !== 200, r); }
  r = await req('PUT', 'n/' + id + '.json', rec(80)); chk('伸びた記録で上書きできる', r.s === 200, r);
  r = await req('PUT', 'n/' + id + '.json', rec(60)); chk('伸びていない記録では上書きできない', r.s !== 200, r);
  r = await req('PUT', 'n/' + id + '/k.json', 3); chk('数だけを小さく書きかえることはできない', r.s !== 200, r);
  r = await req('PUT', 'n/' + id + '/n.json', 'べつの名前'); chk('数が伸びていないのに名前だけ書きかえることはできない', r.s !== 200, r);
  r = await req('DELETE', 'n/' + id + '.json'); chk('記録は消せない', r.s !== 200, r);
  r = await req('PUT', 'n/zzzztest000002.json', rec(1.5)); chk('小数は載せられない', r.s !== 200, r);
  r = await req('PUT', 'n/zzzztest000002.json', rec(99999999)); chk('大きすぎる数は載せられない', r.s !== 200, r);
  r = await req('PUT', 'n/zzzztest000002.json', rec(5, { n: 'あ'.repeat(17) })); chk('長すぎる名前は載せられない', r.s !== 200, r);
  r = await req('PUT', 'n/zzzztest000002.json', rec(5, { b: '<script>' })); chk('技の中身に変な文字は入れられない', r.s !== 200, r);
  r = await req('PUT', 'n/zzzztest000002.json', rec(5, { z: 1 })); chk('よけいな中身は入れられない', r.s !== 200, r);
  r = await req('PUT', 'n/short.json', rec(5)); chk('番号の形がちがうと載せられない', r.s !== 200, r);
  r = await req('PUT', 'd/' + id + '.json', rec(7, { d: 900 })); chk('ダメージの表に載せられる', r.s === 200, r);
  r = await req('PUT', 'd/' + id + '.json', rec(7, { d: 800 })); chk('ダメージが伸びていないと上書きできない', r.s !== 200, r);
  r = await req('PUT', 'd/zzzztest000003.json', rec(7, { d: 999999999 })); chk('ありえないダメージは載せられない', r.s !== 200, r);
  r = await req('PUT', 't/20260101/' + id + '.json', rec(7)); chk('その日の表に載せられる', r.s === 200, r);
  r = await req('PUT', 't/abc/' + id + '.json', rec(7)); chk('日付の形がちがうと載せられない', r.s !== 200, r);
  r = await req('GET', 'n.json?orderBy="k"&limitToLast=5'); chk('多い順に読める', r.s === 200, r);
  r = await req('GET', 't/20260101.json?orderBy="k"&limitToLast=5'); chk('その日の表を多い順に読める', r.s === 200, r);
} catch (e) { chk('試している途中で止まった', false, String(e)); }
try { const tk = await token(); for (const p of ['/kachu/n/' + id, '/kachu/t/20260101', '/kachu/r/' + id, '/kachu/d/' + id, '/kachu/n/zzzztest000003', '/kachu/n/zzzztest000004']) await api('DELETE', p + '.json', undefined, tk); out.push('試したデータを消しました'); } catch (e) { chk('試したデータを消せなかった', false, String(e)); }
console.log((bad ? '::error::' : '::notice::') + out.join(' ／ '));
if (bad) process.exit(1);
