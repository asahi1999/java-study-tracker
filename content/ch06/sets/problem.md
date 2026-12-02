---
id: ch06.sets
rev: 1
type: card
title: 同じものは1つだけ Set
chapter: 6
part: 3
order: 90
concepts: [set, collections-sort]
minutes: 3
source: class
reviewed: false
---

## 説明

魔物図鑑を作る。同じ魔物に何度出会っても、図鑑に載るのは1回だけ。List だと、同じ名前が何度も並んでしまう。

同じものを1つだけ持つ入れ物が **Set**。

```java
Set<String> dex = new TreeSet<>();
dex.add("スライム");
```

- `add(x)` … 入れる。もう入っていれば何もしない。入れたら `true`、もうあって入れなかったら `false` を返す
- `contains(x)` … 入っているか。`remove(x)` … 消す。`size()` … いくつ入っているか
- Set には番号が無いので、`get(i)` は無い。全部を見るときは拡張 `for` を使う

**順番**

- `TreeSet` … 小さい順に並ぶ（`TreeMap` のキーと同じ順）
- `LinkedHashSet` … 入れた順に並ぶ
- `HashSet` もあるが、`HashMap` と同じく順番が決まらないので、この章では使わない

**List を並べる**

`Collections.sort(list)` で、List の中身を小さい順に並べかえる。`Collections.max(list)`・`Collections.min(list)` は、いちばん大きい・小さい値を返す。

- `List.of(...)` で作った List は変えられないので、並べかえられない。`new ArrayList<>(List.of(...))` で、変えられる List に写してから並べる

下のコードは、出会った魔物を図鑑に入れ、HP を並べかえる。`TreeSet` を `LinkedHashSet` に変えて（`import` の行も）、並ぶ順を見くらべてみる。
