---
id: ch06.fix-get-null
rev: 1
type: fix
title: 持っていない物を聞く
chapter: 6
part: 2
order: 80
concepts: [map, wrapper]
minutes: 2
goal: 持っていない物は 0 個と出る
source: class
judge:
  mode: output
  cases:
    - name: 薬・鍵・金貨
expectError:
  kind: exception
  dex: null-pointer
  type: java.lang.NullPointerException
reviewed: true
---

## 問題

持ち物 `bag` に、薬・鍵・金貨がいくつあるかを聞く。ところが、薬の行を出したあと、鍵のところで `NullPointerException` で止まる。

持っていない物は `0 個` と出すように直す。持ち物 `bag` の中身は変えない（最後に出す `bag` に、鍵を足さない）。できあがりはこうなる。

```text
薬 2 個
鍵 0 個
金貨 30 個
{薬=2, 金貨=30}
```

## ヒント1

`bag` に鍵のキーは無い。無いキーを `get` すると、何が返るか。

## ヒント2

返ってきた `null` を `int n` に入れようとして止まっている。キーが無いときは、代わりに 0 がほしい。

## ヒント3

`get` を、キーが無いときに代わりの値を返すメソッドに替える。代わりの値は 0。

## 解説

`bag.getOrDefault(name, 0)` なら、鍵のように無いキーでは `0` が返る。`bag` に組を足さないので、出力の最後の行も変わらない。
`Integer n` にすると止まらないが、`鍵 null 個` と出る。先に `put(name, 0)` すると、`bag` に `鍵=0` が増えてしまう。
