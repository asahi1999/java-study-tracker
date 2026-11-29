---
id: ch05.extends
rev: 1
type: card
title: 親のクラスを受けつぐ
chapter: 5
part: 1
order: 10
concepts: [extends, super, override, polymorphism]
minutes: 3
source: class
allowExtra:
  - api: Monster
    reason: 説明のコードの Monster は、下の例（Example.java）で宣言している
  - api: Pos
    reason: 説明のコードの Pos は、下の例（Example.java）で宣言している
reviewed: true
---

## 説明

第4章の `Monster` に、動き方を足す。スライムは動かない。ゴーストは上へ1マスずつ進む。魔物ごとにクラスを作ると、`name`・`mark`・`pos` を何度も書くことになる。

そこで、共通の部分は `Monster` に1回だけ書き、違うところだけを別のクラスに書く。これを**継承**と呼ぶ。

```java
class Ghost extends Monster {
    Ghost(Pos pos) {
        super("ゴースト", 'G', pos);
    }
}
```

- `extends Monster` … `Monster` のフィールドとメソッドを、そのまま受けつぐ。`Monster` を**親**、`Ghost` を**子**と呼ぶ
- `super(...)` … 親のコンストラクタを呼ぶ。ふつうは、子のコンストラクタの `{ }` の中の、いちばん最初に書く。値は、親のコンストラクタの引数の順に渡す
- 子のクラスに書かなかったメソッドは、親のものが動く。下の `Slime` は `next` を書いていないので、`Monster` の `next`（その場にいる）が動く

**上書き（@Override）**

子のクラスで、親と同じ名前・同じ引数のメソッドを書くと、親のメソッドを**上書き**できる。第4章の `toString` と同じ。

- 上に `@Override` を付ける。名前を打ち間違えると、コンパイラが教えてくれる
- 子のメソッドの中でも、受けついだ `pos` や `name` をそのまま使える

**親の型の変数**

子のオブジェクトは、親の型の変数や配列に入れられる。`Monster[]` に、スライムもゴーストも並べられる。

- `m.next(hero)` と書くと、`m` に入っている**本当のクラス**の `next` が動く。変数の型が `Monster` でも、中身がゴーストならゴーストの `next`
- 同じ呼び方で、魔物ごとに違う動きをする。これを**ポリモーフィズム**と呼ぶ

下のコードは、スライムとゴーストを1回ずつ動かす。`Ghost` の `next` の名前を `nxt` に変えて、`@Override` が出すエラーを見てみる。
