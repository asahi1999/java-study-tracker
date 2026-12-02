---
id: ch07.load-save
rev: 1
type: implement
title: セーブデータをロードする
chapter: 7
part: 4
order: 130
concepts: [try-catch, custom-exception, map]
minutes: 3
goal: 壊れた行を報告してロード
showcase: true
source: class
judge:
  mode: tests
reviewed: false
---

## 問題

セーブデータ全体をロードする `load` を書く。1行ずつ `readLine` で読み、読めた行は、名前と値を `data`（TreeMap）に入れる。`readLine` は、前の問題の `readValue` と同じ壊れ方で `BrokenSaveException` を投げ、読めた行は `SaveLine`（名前 `key()` と値 `value()`）を返す。

壊れた行があっても止めずに、次の行へ進む。壊れた行は `2行目が壊れている: gold=12O` のように、セーブデータの何行目か（1 から数える）と中身を出す。最後に `data` を返す。

`main` は、ロードした結果から勇者の状態を出す。無い値は、決まった値（HP 30・金貨 0・位置 (1, 1)）にする。できあがりはこうなる。

```text
2行目が壊れている: gold=12O
4行目が壊れている: y
読めた 2 / 4 行
HP 25 金貨 0 位置 (3, 1)
```

判定では、ほかのセーブデータ（壊れた行が無い、1行目が壊れている など）でも `load` を呼んで確かめる。

## ヒント1

`readLine` は検査例外を投げるかもしれない。どこで捕まえると、壊れた行のあとも読み続けられるか。

## ヒント2

try を `for` の外に置くと、最初の壊れた行で `for` ごと終わる。1行ごとに捕まえる。何行目かは、`readLine` に渡す番号で決まり、例外のフィールドに入って返ってくる。

## ヒント3

`for` の中で、`readLine` を呼んで `data` に `put` するところを try で囲む。catch の型は `BrokenSaveException`。出す文字は、捕まえた例外の `lineNo` と `line` から作る。

## 解説

`for (int i = 0; i < save.length; i++)` の中で、try に `SaveLine s = readLine(save[i], i + 1);` と `data.put(s.key(), s.value());` を書く。catch では `e.lineNo + "行目が壊れている: " + e.line` を出す。
`readLine` に `i` を渡すと、番号が 0 から始まる。try を `for` の外に置くと、`gold=12O` で止まり、`x=3` を読まない。
これで、セーブデータが壊れていても落ちずに、どの行が壊れていたかを報告できる。本物のファイルの読み書きは、手元課題 p07 で行う。
