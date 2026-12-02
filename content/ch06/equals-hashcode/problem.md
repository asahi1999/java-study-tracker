---
id: ch06.equals-hashcode
rev: 1
type: card
title: 同じアイテムとは
chapter: 6
part: 4
order: 120
concepts: [equals-hashcode, object-equals]
minutes: 3
source: class
allowExtra:
  - api: Gem
    reason: 説明のコードの Gem は、下の例（Example.java）で宣言している
reviewed: false
---

## 説明

List の `contains`・`indexOf`・`remove(x)` は、中の物と x を `equals` で比べる。第4章のとおり、record は `equals` が中身を比べる。でも自分で書いた `class` の `equals` は、何もしなければ `==` と同じ（同じオブジェクトかどうか）。

だから、`new` で作り直した宝石は、色が同じでも `contains` で見つからない。中身が同じなら同じとみなすには、`equals` を上書きする。

```java
@Override
public boolean equals(Object o) {
    if (o instanceof Gem other) {
        return color.equals(other.color);
    }
    return false;
}
```

- 形はいつもこう: `public boolean equals(Object o)`。`public` を付け、引数の型は `Object`（どんなオブジェクトでも渡せる型）にする。`Gem` と書くと、別のメソッドになって `contains` からは呼ばれない
- 第5章の `instanceof` のパターンで、`o` が `Gem` のときだけ中身を比べる。違う型なら `false`
- 比べたいフィールドが2つ以上なら、`&&` でつなぐ。文字列は `equals`、`int` は `==` で比べる

**hashCode も組で上書きする**

`equals` を上書きしたら、`hashCode` も必ず上書きする。「`equals` が `true` の2つは、`hashCode` も同じ数を返す」という約束がある。

```java
@Override
public int hashCode() {
    return Objects.hash(color);
}
```

- `Objects.hash(…)` に、`equals` で比べたフィールドを全部渡す（`import java.util.Objects;` が要る）
- `HashMap`・`HashSet` は、この数で物を探す。上書きを忘れると、同じ中身でも見つからない（この章では使わないが、現場ではよく使う）

下のコードは、赤い宝石を `new` で作り直して探す。`equals` と `hashCode` を消して、出る値がどう変わるか見てみる。
