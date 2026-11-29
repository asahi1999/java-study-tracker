---
id: ch05.abstract-interface
rev: 1
type: card
title: 形だけ決める
chapter: 5
part: 3
order: 60
concepts: [abstract, interface]
minutes: 3
source: class
allowExtra:
  - api: Pos
    reason: 説明のコードの Pos は、下の例（Example.java）で宣言している
reviewed: true
---

## 説明

**abstract**

今の `Monster` の `next` は「その場にいる」。新しい魔物で `next` を書き忘れても、エラーにならずに、動かない魔物ができてしまう。

魔物はどれも、自分の動き方を必ず決める。それなら、`Monster` には `next` の形だけを書き、中身は子に任せる。

```java
abstract class Monster {
    abstract Pos next(Pos hero);
}
```

- `abstract` を付けたメソッドは、`{ }` の中身を書かずに `;` で終える。名前・引数・戻り値の型だけを決める
- 子のクラスは、このメソッドを必ず上書きする。書かないとコンパイルエラーになる
- `abstract` なメソッドを持つクラスには、`abstract class` と書く。`new Monster(...)` では作れない。作れるのは子のクラスだけ
- フィールドやコンストラクタは、今までどおり書ける
- `private` のフィールドは、子のクラスからも使えない。子のクラスから使いたいときは `protected` を付ける

**interface**

クラスの親子とは別に、「このメソッドを持っている」という約束だけを決める型がある。それが **interface**。

```java
interface OnMap {
    Pos where();
    char mark();
}

class Hero implements OnMap {
    Pos pos;

    Hero(Pos pos) {
        this.pos = pos;
    }

    public Pos where() {
        return pos;
    }

    public char mark() {
        return '@';
    }
}
```

- interface のメソッドは、形だけを書く（`abstract` は書かなくてよい）。フィールドは持たない
- `implements OnMap` … この約束を守る、という印。約束のメソッドを全部書かないと、コンパイルエラーになる
- interface のメソッドは、いつも `public`。書くほうのクラスでも `public` を付ける。付けないとコンパイルエラーになる
- `extends` で受けつげる親は1つだけ。`implements` は `,` で区切っていくつでも書ける
- `OnMap[]` のように、interface も型として使える。勇者と宝箱のように、親子でないクラスを1つの配列に並べられる

下のコードは、`abstract` な `Monster` を受けつぐスライムとコウモリを動かす。`main` に `new Monster("石像", 'M', new Pos(6, 2));` を書いて、出るエラーを見てみる。
