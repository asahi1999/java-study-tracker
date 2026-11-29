---
id: ch05.golem-class
rev: 1
type: implement
title: ゴーレムのクラスを作る
chapter: 5
part: 3
order: 85
concepts: [extends, super, override, abstract]
minutes: 3
goal: ゴーレムが下へ進む
optional: true
source: class
judge:
  mode: tests
expectError:
  kind: compile
  dex: cannot-find-symbol
allowExtra:
  - api: Golem
    reason: ひな形の main は、学習者がこれから書く Golem を使う（ひな形のままはコンパイルエラーの問題）
reviewed: false
---

## 問題

新しい魔物ゴーレムのクラス `Golem` を、1から書く。`main` はもう `Golem` を使っているが、クラスが無いので、コンパイルエラーになる。`// ここに Golem を書く` を書きかえる。

- `abstract` な `Monster` を受けつぐ
- コンストラクタは位置 `Pos` だけを受け取る。名前は `ゴーレム`、マップの文字は `O`（英字の大文字）
- ゴーレムは、勇者がどこにいても、1ターンに下へ1マス進む

`main` を動かすと、2ターンのあとの位置がこう出る。

```text
スライム S (5, 3)
ゴーレム O (3, 3)
```

判定では、いろいろな位置でゴーレムを作り、フィールドと `next` が返す位置を直接確かめる。

## ヒント1

折りたたみの中の `Slime` が手本になる。`class 名前 extends Monster`・コンストラクタ・`next` の3つを、同じ形で書く。

## ヒント2

`Monster` のコンストラクタは、名前・文字・位置の3つを受け取る。子のコンストラクタの最初で、`super(...)` に3つを渡す。名前と文字は、ゴーレムの決まった値。

## ヒント3

下へ1マスは、`y` が1つ増える。`next` は、新しい `Pos` を作って返す。`x` はそのまま。

## 解説

`super("ゴーレム", 'O', pos)` で親のフィールドを決め、`@Override` した `next` で `new Pos(pos.x(), pos.y() + 1)` を返す。
`next` を書かないと「`abstract` なメソッドを書いていない」のエラーになる。`super(...)` を書かないと、親のコンストラクタに渡す値が無いので、エラーになる。
