---
id: ch04.private-tostring
rev: 1
type: card
title: 守る・見せる・共有する
chapter: 4
part: 4
order: 90
concepts: [private, to-string, static]
minutes: 3
source: class
reviewed: false
---

## 説明

**private とゲッター**

今までは、`yu.hp = -5;` のように、外からどんな値でも入れられた。フィールドに `private` を付けると、クラスの外からは読むことも書くこともできなくなる（コンパイルエラー）。

- 読むためのメソッドを用意する。`int getHp() { return hp; }` のような、値を返すだけのメソッドを**ゲッター**と呼ぶ
- 変えるときも、決まったメソッド（下の `damage`）を通す。HP が 0 より下にならないことを、クラスの中で守れる
- `public` は `private` の反対で、どこからでも使える印

**toString の上書き**

`System.out.println(yu)` と書くと、Java は `yu` の `toString()` が返す文字列を出す。文字列と `+` でつなぐときも同じ。自分で書かないと、`Hero@1b6d3586` のような意味の無い文字列になる。

- `public String toString()` を書き、出したい形の文字列を返す。`public` と `String` は、この形のまま書く
- `@Override` は「元からあるメソッドを書きかえる」印。名前を打ち間違えると、コンパイラが教えてくれる

**static**

`static` を付けたものは、オブジェクトではなく、クラスに1つだけある。

- `static int count;` … 全部のオブジェクトで1つを分け合う。`Hero.count` のように、クラスの名前で読む
- `main` も `static`。オブジェクトを作る前に動くため。`Main` に自分のメソッドを書いて `main` から呼ぶときは、`static` を付ける（下の `show`）

下のコードの `yu.damage(12)` を `yu.damage(40)` に変えてみる。HP は 0 で止まる。
