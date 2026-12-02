---
id: ch06.maps
rev: 1
type: card
title: 名前で引く表 Map
chapter: 6
part: 2
order: 50
concepts: [map, linked-hash-map, wrapper]
minutes: 3
source: class
reviewed: false
---

## 説明

持ち物が増えると、「薬は何個？」と数で知りたくなる。List を前から数えてもよいが、名前からすぐに数を引けると楽。

キー（名前）と値（数）を組にして持つ表が **Map**。

```java
Map<String, Integer> hp = new TreeMap<>();
hp.put("スライム", 12);
int slime = hp.get("スライム");
```

- `Map<String, Integer>` … キーが `String`、値が `Integer` の表。値の `int` は、List と同じく `Integer` と書く
- `put(キー, 値)` … 組を入れる。同じキーで入れ直すと、値が上書きされる（キーは1つのまま）
- `get(キー)` … 値を取る。そのキーが無いと `null`（何も無い）が返る
- `getOrDefault(キー, 0)` … キーが無ければ、代わりに `0` を返す
- `containsKey(キー)` … そのキーがあるか。`remove(キー)` … 組を消す。`size()` … 組の数

**null を int に入れると止まる**

`int n = hp.get("ドラゴン");` は、`null` を `int` に変えようとして `NullPointerException` で止まる。無いかもしれないキーは、`getOrDefault` で引く。

**順番**

- `TreeMap` … キーの小さい順に並ぶ。文字列は文字の番号の順（カタカナは、だいたい五十音順。漢字は読みの順にならない）
- `LinkedHashMap` … 入れた順に並ぶ
- `HashMap` という Map もあるが、並ぶ順番が決まらない（このアプリと手元で、出る順が変わる）。この章では使わない

**全部を順に見る**

`for (Map.Entry<String, Integer> e : hp.entrySet())` で、組を1つずつ取り出せる。`e.getKey()` がキー、`e.getValue()` が値。キーだけなら `hp.keySet()`、値だけなら `hp.values()`。

下のコードは、魔物の HP を表にする。`TreeMap` を `LinkedHashMap` に変えて（`import` の行も）、並ぶ順を見くらべてみる。
