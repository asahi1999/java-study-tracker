---
id: ch04.classes
rev: 1
type: card
title: クラスで勇者を作る
chapter: 4
part: 1
order: 10
concepts: [main-method, class, field, new-object]
minutes: 3
source: class
reviewed: true
---

## 説明

第3章までは、勇者の名前と HP を別々の変数で持っていた。勇者が2人、魔物が3体になると、変数がばらばらに増える。そこで、名前と HP をひとまとめにした型を自分で作る。それが**クラス**。

```java
class Hero {
    String name;
    int hp;
}
```

- `class Hero` … `Hero` という型の設計図。クラスの名前は大文字で始める
- `name`・`hp` … **フィールド**。設計図から作った1つ1つが持つ変数
- `new Hero()` … 設計図から勇者を1人作る。できたもの（**オブジェクト**）は `Hero` 型の変数に入れる
- `yu.hp` … `yu` の勇者の `hp`。`.` でフィールドを読み書きする
- 値を入れる前のフィールドは `0`。`String` なら `null`（何も無い、という印）

`Hero leader = yu;` と書いても、勇者は増えない。同じ勇者を2つの名前で指すだけ。第3章で、メソッドに渡した配列の中身を書きかえると、呼んだ側の配列も変わったのと同じ。

**ここから書き出しが変わる。** 現場の Java は、`void main()` ではなく、この形で書く。

```java
public class Main {
    public static void main(String[] args) {
        // ここから始まる
    }
}
```

- `public class Main` … プログラム全体も1つのクラス。名前はファイルの名前（`Main.java`）とそろえる
- `public static void main(String[] args)` … 始まりのメソッド。今は決まった形として覚える。`public`・`static` はこの章で出てくる。`args` は、ここでは使わない
- 第0〜3章の `void main()` は、外側のクラスを省いた短い書き方だった

現場では、クラスごとにファイルを分ける（`Hero.java` と `Main.java`）。ここでは1つのファイルに並べて書く。

下のコードは、勇者を2人作る。`mina.hp - 5` を `yu.hp - 5` に変えてみる。
