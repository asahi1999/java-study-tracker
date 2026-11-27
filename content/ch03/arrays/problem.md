---
id: ch03.arrays
rev: 1
type: card
title: 配列で並べる
chapter: 3
part: 1
order: 10
concepts: [array, for-each, arrays-util]
minutes: 2
source: compact
render: tiles
reviewed: false
---

## 説明

第2章では、松明の列を `for` と `if` で1マスずつ決めて描いた。今度は、列そのものを1つの変数にしまっておく。それが**配列**。

配列は、同じ型の値を1列に並べたもの。`[ ]` の中の番号で、1つずつ読んだり書きかえたりする。

```java
void main() {
    int[] gold = {5, 0, 7};
    System.out.println(gold[0]);
    gold[1] = 3;
    System.out.println(gold.length);
    System.out.println(Arrays.toString(gold));
}
```

- `int[]` … `int` の配列の型。`char[]` なら `char` の配列
- `{5, 0, 7}` … 中身を並べて作る。`new int[3]` なら、`0` が3つの配列を作る
- 番号は **0 から**。最初は `gold[0]`、最後は `gold[2]`
- `gold.length` … 中身の数（ここでは 3）。最後の番号は `length - 1`
- `Arrays.toString(gold)` … `[5, 3, 7]` の形の文字列にする。中身を確かめるのに使う
- `Arrays.fill(gold, 0)` … 全部を同じ値にする

全部を順に見るときは、ループを使う。

- `for (int i = 0; i < row.length; i++)` … 番号 `i` も使える
- `for (char tile : row)` … **拡張 `for`**。番号を使わず、中身が前から順に `tile` に入る

下のコードは、床の列に松明を2つ置いて描く。`row[4]` を `row[1]` に変えてみる。
