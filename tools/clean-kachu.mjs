// 火中の栗のランキングから、ありえない記録を消す（消す前の中身は backup.json に残し、GitHub の実行結果から取り出せる）
// ありえない記録：時間のわりに倒した数が多すぎる／倒した数のわりにレベルが高すぎる／2時間より長い、または名前で不正を名乗ったもの
import fs from 'fs';
import { token, api } from './fb.mjs';
const tk = await token();
const lim = v => v && v.k <= (v.s + v.s * v.s / 90) * 2.3 + v.s / 10 + 100 && v.lv * v.lv * v.lv <= v.k * 700 + 1000 && v.s <= 7200;
const bad = v => !lim(v) || /nyosu|チート/i.test(String(v && v.n || ''));
const n = JSON.parse(await api('GET', '/kachu/n.json', undefined, tk)) || {};
const t = JSON.parse(await api('GET', '/kachu/t.json', undefined, tk)) || {};
const del = {}, keep = {};
for (const [h, v] of Object.entries(n)) if (bad(v)) { del['n/' + h] = null; keep['n/' + h] = v; }
for (const [d, o] of Object.entries(t)) for (const [h, v] of Object.entries(o || {})) if (bad(v)) { del['t/' + d + '/' + h] = null; keep['t/' + d + '/' + h] = v; }
fs.writeFileSync('backup.json', JSON.stringify(keep, null, 1));
const ks = Object.keys(del); console.log('消す記録：', ks.length, '件');
for (const x of Object.values(keep).slice(0, 5)) console.log(' 例：', x.n, x.k, '体', x.s, '秒', 'レベル', x.lv);
for (let i = 0; i < ks.length; i += 200) { const part = {}; for (const k of ks.slice(i, i + 200)) part[k] = null; await api('PATCH', '/kachu.json', part, tk); }
console.log('::notice::ありえない記録を ' + ks.length + ' 件消しました（消す前の中身は backup に残しました）');
