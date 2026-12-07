# 名前の時価（ランキングのルール）

ゲーム本体は nasubi-site の `jika` フォルダ（https://nasubi-no-oniwa.com/jika/）。
このリポジトリは、ルール `database.rules.jika.json` を上げると、自動で Firebase（sakasama-drop）の `jika` の部分だけに反映するためのもの。ほかのゲームのルールはそのまま残る。

- 鍵：Settings → Secrets and variables → Actions の `SAKASAMA_SERVICE_ACCOUNT`
- 置き場所：`jika/n/名前の番号`（競りにかけられた名前。n＝名前、b＝落札額、ts＝時刻）、`jika/c`（出品された数。出品番号に使う）
- 名前1つにつき1件。一度載った名前は書きかえも消すこともできない。数は1ずつしか増やせない。
- 買った人と理由は名前から毎回同じものが決まるので、データベースには入れていない（ランキングは見る人の言語で出る）。

## 私の今年（watashi）
ゲーム本体は nasubi-site の `watashi` フォルダ（https://nasubi-no-oniwa.com/watashi/）。ルール `database.rules.watashi.json` を上げると、自動で sakasama-drop の `watashi` の部分だけに反映する。
- 置き場所：`watashi/c/字の番号`（その字が出た人の数。番号は字のコードの16進）、`watashi/n`（これまでの診断の回数）
- 数は1ずつしか増やせない。減らす・消すことはできない。

## 力を見せつけろ！（sentoryoku）
ゲーム本体は nasubi-site の `sentoryoku` フォルダ（https://nasubi-no-oniwa.com/sentoryoku/）。ルール `database.rules.sentoryoku.json` を上げると、自動で sakasama-drop の `sentoryoku` の部分だけに反映する。
- 置き場所：`sentoryoku/n/名前の番号`（はかった名前。n＝名前、b＝戦闘力（2147483648 は計測不可）、ts＝時刻）
- 名前1つにつき1件。一度載った名前は書きかえも消すこともできない。
