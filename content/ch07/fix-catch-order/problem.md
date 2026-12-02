---
id: ch07.fix-catch-order
rev: 1
type: fix
title: 届かない catch
chapter: 7
part: 2
order: 60
concepts: [multi-catch]
minutes: 2
goal: 壊れ方ごとに文が分かれる
source: class
judge:
  mode: output
  cases:
    - name: 3行のセーブデータ
expectError:
  kind: compile
  dex: already-caught
reviewed: false
---

## 問題

セーブデータを読む。値が数字じゃない行と、それ以外の壊れ方の行で、出す文を分けたい。ところが、コンパイルエラーになる。

catch の `{ }` の中身は変えずに直す。できあがりはこうなる。

```text
hp は 30
gold=12O … 数字じゃない
x … 読めない
```

## ヒント1

エラーの文は「`NumberFormatException` は、もう捕まえてある」という意味。どの catch が、先に捕まえているか。

## ヒント2

`Exception` は `NumberFormatException` の親。親の型の catch は、子の型の例外も捕まえる。例外が起きると、上の catch から順に型を見る。

## ヒント3

狭い（子の）型の catch は先、広い（親の）型の catch は後。今の並びと比べる。

## 解説

`catch (NumberFormatException e)` を上、`catch (Exception e)` を下にする。数字じゃない行は上で捕まり、`x` の行（`parts[1]` がはみ出す）は下で捕まる。
`Exception` の catch を消すとコンパイルは通るが、`x` の行で `ArrayIndexOutOfBoundsException` が捕まらずに止まる。`Exception` を `RuntimeException` に変えても、`NumberFormatException` の親なので同じエラーになる。
