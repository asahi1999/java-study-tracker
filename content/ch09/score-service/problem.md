---
id: ch09.score-service
rev: 1
type: implement
title: ランキングの Service
chapter: 9
part: 3
order: 90
concepts: [service-di, stream, comparator]
minutes: 3
goal: 歩数の少ない順に3人が出る
source: class
judge:
  mode: tests
reviewed: false
---

## 問題

手元課題 p09 の段階5で書く `ScoreService` の中身を、Spring Boot を使わずに書く（`@Service` は付けない）。記録は Service が `List` で持つ。

`top3` を書く。歩数（`steps`）の少ない順に3件を返す。

- 3件より少なければ、あるだけ返す
- 同じ歩数なら、先に登録したほうが上
- `top3` を呼んでも、`all` の順番（登録した順）は変えない

今は空の List を返している。できあがりはこうなる。

```text
== ランキング ==
リク 12歩
ミナ 25歩
ケン 25歩
== 記録（登録した順） ==
ユウ 40歩
ミナ 25歩
リク 12歩
ケン 25歩
サラ 30歩
```

判定では、ほかの記録でも `top3` と `all` を呼んで確かめる。

## ヒント1

第8章の「上位3件のランキング」と同じく、Stream で並べて3件だけ通す。並べる順が違う。

## ヒント2

並べ方は `Comparator.comparingInt(Score::steps)`（少ない順）。Stream の `sorted` は、同じ値どうしの順番を変えない。

## ヒント3

`scores.stream()` から始めて、`sorted` → `limit` とつなぎ、最後に List にする。`scores.sort(…)` は使わない。

## 解説

`return scores.stream().sorted(Comparator.comparingInt(Score::steps)).limit(3).toList();` の形。`sorted` は同じ歩数の順番を変えないので、先に登録したミナがケンより上になる。
`scores.sort(…)` で並べると、Service が持っている List そのものの順番が変わり、`all`（`GET /api/scores`）まで歩数の順になる。`.reversed()` を付けると、歩数の多い順になる。
