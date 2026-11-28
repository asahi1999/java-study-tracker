---
id: ch05.patterns
rev: 1
type: card
title: 型を見分ける
chapter: 5
part: 5
order: 130
concepts: [instanceof-pattern, sealed, record-pattern]
minutes: 3
source: class
allowExtra:
  - api: Chaser
    reason: 説明のコードの Chaser は、前の問題で作ったチェイサーのクラス
reviewed: true
---

## 説明

`Monster[]` に並べると、どの魔物も `Monster` として扱える。でも、チェイサーにしか無いメソッドは、`Monster` 型の変数からは呼べない（コンパイルエラー）。

**キャストと ClassCastException**

第1章の `(int) 3.7` と同じ書き方で、`(Chaser) m` と書くと、`m` をチェイサーとして使える。

- `Chaser c = (Chaser) m;` … `m` の中身が本当にチェイサーなら、`c` からチェイサーのメソッドを呼べる
- 中身がスライムだと、`ClassCastException` という例外で止まる。コンパイラは、配列の中身までは調べない

**instanceof**

`m instanceof Chaser` は、`m` の中身がチェイサーなら `true`。

```java
if (m instanceof Chaser c) {
    // ここでは c をチェイサーとして使える
}
```

- 型の後ろに名前（`c`）を書くと、`true` のときだけ、その名前の変数ができる。キャストを別に書かなくてよい
- `c` は `if` の `{ }` の中だけで使える

**sealed とパターンの switch**

`sealed interface Item permits Potion, Gold` と書くと、`Item` になれるのは `Potion` と `Gold` だけ、と決められる。

- `switch` の `case` に型を書ける。`case Gold g ->` なら、中身が `Gold` のとき `g` として使える
- record なら、`case Gold(int amount) ->` のように、中の値をそのまま取り出せる（record のパターン）。`( )` の中は、record を書いたときと同じ順・同じ型
- sealed なので、Java は種類が全部でいくつあるかを知っている。全部の種類を `case` に書けば、`default` は要らない。1つ足りないと、コンパイルエラーで教えてくれる

下のコードは、袋の中の道具を見分ける。`Item[] bag` に `new Potion(25)` を足してみる。
