// tools/kachu-put.json に書いた記録を、火中の栗のランキングに管理者として書きこむ（消すことはしない）
import fs from 'fs';
import { token, api } from './fb.mjs';
const add = JSON.parse(fs.readFileSync('tools/kachu-put.json', 'utf8')), tk = await token();
for (const k of Object.keys(add)) if (!/^(n|t\/20\d{6}|d)\/[a-z0-9]{14}$/.test(k) || add[k] === null) throw new Error('書きこめない場所：' + k);
await api('PATCH', '/kachu.json', add, tk);
for (const k of Object.keys(add)) { const v = JSON.parse(await api('GET', '/kachu/' + k + '.json', undefined, tk)); console.log('::notice::書きこみました ' + k + ' ' + (v && v.n) + ' ' + (v && v.k)); }
