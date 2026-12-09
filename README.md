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

## カニの身、詰まってる？（kani）
ゲーム本体は nasubi-site の `kani` フォルダ（https://nasubi-no-oniwa.com/kani/）。ルール `database.rules.kani.json` を上げると、自動で sakasama-drop の `kani` の部分だけに反映する。
- 置き場所：`kani/r/端末の番号`（n＝名前、g＝重さ×10、t＝身の種類 0かすかす〜5はさみ、s＝見た目の番号、ts＝時刻）、`kani/fuzei`（甲羅酒で風情を楽しんだ回数の合計）
- ひとり1件。いまより重い記録でしか書きかえられない。身の種類ごとにありえない重さははじく。風情の回数は1ずつしか増やせない。

## プッチンプリンのあれ（pucchin）
ゲーム本体は nasubi-site の `pucchin` フォルダ（https://nasubi-no-oniwa.com/pucchin/）。ルール `database.rules.pucchin.json` を上げると、自動で sakasama-drop の `pucchin` の部分だけに反映する。
- 置き場所：`pucchin/p/端末の番号`（始めた時刻。サーバーの時刻しか書けず、だれも読めない）、`pucchin/r/端末の番号`（n＝名前、s＝生きのびた秒数×100、ts＝時刻）、`pucchin/sv/端末の番号`（平らになって生き残った人。1人1回）
- ひとり1件。いまより長い記録でしか書きかえられない。始めてからの時間より長い秒数ははじく。
