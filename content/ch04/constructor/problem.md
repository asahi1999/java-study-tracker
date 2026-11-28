---
id: ch04.constructor
rev: 1
type: card
title: コンストラクタとメソッド
chapter: 4
part: 2
order: 40
concepts: [constructor, this, instance-method]
minutes: 3
source: class
reviewed: false
---

## 説明

`new` のあとで、フィールドに1つずつ値を入れるのは手間がかかる。入れ忘れも起きる。作るときに値を渡せるようにするのが**コンストラクタ**。

```java
Monster(String name, int hp) {
    this.name = name;
    this.hp = hp;
}
```

- クラスと同じ名前で、戻り値の型を書かない。`new` のときに1回だけ動く
- `new Monster("スライム", 12)` と書くと、`"スライム"` が `name` に、`12` が `hp` に入る。値は**前から順に**引数に入る
- `this.name` … このオブジェクトのフィールド `name`。引数も `name` なので、`this.` を付けて区別する
- `name = name;` と書くと、引数に引数を入れるだけ。フィールドは `null` のまま
- コンストラクタを書くと、`new Monster()` のように値を渡さずには作れなくなる

クラスの `{ }` の中には、メソッドも書ける。書き方は第3章のメソッドと同じ。これを**インスタンスメソッド**と呼ぶ。

- `slime.hit(7)` … `slime` の `hit` を呼ぶ。中の `hp` は `slime` の `hp`
- `bat.hit(4)` なら、同じメソッドが `bat` の `hp` を使う
- メソッドの中では、`hp` とだけ書けば、そのオブジェクトのフィールドになる

下のコードは、魔物を2体作って攻撃する。最後の `slime.hit(5)` を `bat.hit(5)` に変えてみる。
