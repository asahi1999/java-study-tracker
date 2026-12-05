---
id: p07
rev: 1
chapter: 7
title: セーブとロード
source: class
mainFile: SaveGame.java
learnerFiles: [SaveGame.java]
stages:
  - id: save
    n: 1
    title: ファイルにセーブする
    file: SaveGame.java
    minutes: 15
    mode: tests
  - id: load
    n: 2
    title: ファイルからロードする
    file: SaveGame.java
    minutes: 20
    mode: tests
  - id: broken
    n: 3
    title: 壊れた行を報告する
    file: SaveGame.java
    minutes: 25
    mode: tests
reviewed: true
---

## 段階1

勇者の状態を、本物のファイルにセーブします。ブラウザではファイルを読み書きできないので、ここで初めて動かします。書くファイルは `SaveGame.java` です（3段階とも同じファイル）。

勇者は `Player`（`name`・`hp`・`gold`・`x`・`y` を持つ record）です。セーブデータは、第7章と同じく1行に `名前=値` を1つ書きます。

```text
name=アサヒ
hp=25
gold=40
x=3
y=1
```

書くメソッドは2つです。

- `toText(p)` … 勇者を、上の形の文字列にして返す。順番は name・hp・gold・x・y。どの行も改行 `\n` で終わる（最後の行も）
- `save(file, p)` … `toText(p)` の文字列を、ファイル `file` に書く

ファイルに書くには、次の2つを使います。

- `Path` … ファイルの場所。`Path.of("save.txt")` は、今のフォルダ（`ch07`）の中の `save.txt`
- `Files.writeString(file, 文字列)` … 文字列をファイルに書く。ファイルが無ければ作り、あれば前の中身と置きかえる

ファイルの読み書きは、書けない場所などで失敗することがあります。そのときは `IOException` が起きます。これは検査例外なので、`save` には `throws IOException` が付いています（もう書いてあります）。

- 判定（`Cmd+Shift+B`）は、`.jq` の中にテスト用のファイルを作って確かめ、終わったら消します。あなたの `save.txt` は使いません
- できたら、ターミナルで `java SaveGame.java` と打ちます。`ch07` に `save.txt` ができます。VS Code で開いて、中身を見ます

## 段階1 ヒント1

`toText` は、`"name=" + p.name() + "\n"` のような行を、`+` で5つつなげます。record の値は `p.hp()` のように、名前に `()` を付けて取り出します。

## 段階1 ヒント2

`save` では、ファイルの場所に、引数の `file` をそのまま使います。`Path.of("save.txt")` と書くと、判定のファイルではなく、いつも `save.txt` に書いてしまいます。

## 段階1 ヒント3

`save` の中身は1行です。`Files.writeString` の1つ目に `file`、2つ目に `toText(p)` を渡します。

## 段階2

セーブしたファイルから、勇者をロードします。`load(file)` を書きます。

- `Files.readAllLines(file)` … ファイルを読んで、1行ずつの `List<String>` にする（行の終わりの改行は入らない）
- 1行ずつ `=` で名前と値に分け、`data`（TreeMap。キーが名前、値が値の文字列）に `put` する
- 最後の `return fromMap(data);` は、もう書いてあります。`fromMap` が、`data` の値から勇者を作ります。無い値は、はじめの値（HP 30・金貨 0・位置 (1, 1)）にします

行の順番が違うファイルや、値が足りないファイルも読めるように、行の何番目かではなく、名前で入れます。この段階では、壊れた行は来ません。

できたら、`java SaveGame.java` をもう一度動かします。`save.txt をロードしました` と出て、金貨が 10 枚ずつ増えていきます。冒険が続きから始まります。

## 段階2 ヒント1

`List<String> lines = Files.readAllLines(file);` で全部の行が取れます。あとは、拡張 `for` か、番号の `for` で1行ずつ見ます。

## 段階2 ヒント2

`"hp=25".split("=")` は `["hp", "25"]` になります。0番が名前、1番が値です。

## 段階2 ヒント3

`for` の中で、行を `split("=")` した配列を変数に入れ、`data.put(配列の0番, 配列の1番);` と書きます。数にするのは `fromMap` がするので、ここでは文字列のまま入れます。

## 段階3

`save.txt` を開いて、`gold=` の行の最後に英字の `O`（オー）を足し（`gold=20O` など）、保存してから `java SaveGame.java` を動かしてみます。`fromMap` の `parseInt` で `NumberFormatException` が起き、冒険が止まります。

壊れた行があっても止まらずに、どの行が壊れていたかを報告するようにします。

- `parseLine(line, lineNo)` … 1行を `=` で分けて、`[名前, 値]` の配列を返す。壊れた行なら、`BrokenSaveException`（もう書いてあります。行の番号 `lineNo` と中身 `line` を持つ）を投げる
  - `=` で分けて2つにならない行（`y`・`a=b=c` など）は壊れている
  - 名前が `name` でない行で、値が数でない行（`gold=20O` など）は壊れている。名前は数でなくてよい
- `load` … 1行ずつ `parseLine` で分ける。壊れた行は `data` に入れずに、次の行へ進む。そのとき、何行目か（1 から数える）と中身を、次の形で出す

```text
3行目が壊れている: gold=20O
```

判定は、全部の段階を毎回動かします。段階2のテストも、書きかえた `load` で動きます。段階3を書いたあとに段階2が FAIL に戻ったら、`parseLine` が壊れていない行（`name=ミナ` など）まで壊れていると判定していないか見ます。

できたら、壊したままの `save.txt` で `java SaveGame.java` を動かします。報告が出て、冒険は止まりません。金貨の行は読めなかったので、はじめの 0 枚から数え直しになります。

## 段階3 ヒント1

第7章の「壊れた行で投げる」「セーブデータをロードする」と同じ形です。数かどうかは、`Integer.parseInt` を動かしてみると分かります。

## 段階3 ヒント2

`parseLine` では、`NumberFormatException` を try と catch で捕まえて、catch の中で `throw new BrokenSaveException(lineNo, line);` と投げ直します。名前が `name` の行は、`parseInt` を動かしません。

## 段階3 ヒント3

`load` では、`for` の中で `parseLine` を呼んで `put` するところを try で囲み、`catch (BrokenSaveException e)` で `e.lineNo` と `e.line` を出します。try を `for` の外に置くと、最初の壊れた行で全部止まります。`parseLine` に渡す番号は `i + 1` です。

## まとめ

`Files` と `Path` で本物のファイルに読み書きし、壊れたセーブデータでも止まらずに報告できるようになりました。ファイルが外から書きかえられても、例外で守れます。第8章では、冒険の記録をラムダと Stream で並べかえ、ランキングと棒グラフにします。
