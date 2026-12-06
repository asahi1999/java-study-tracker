---
id: ch09.post-body
rev: 1
type: quiz
title: POST で受け取る
chapter: 9
part: 2
order: 60
minutes: 2
optional: true
choices:
  - ユウ は 15 歩
  - 400 になる（キーの順番が、record の部品の順番と違う）
  - 405 になる（POST は、画面からは送れない）
answer: 0
reviewed: true
---

## 問題

配った画面の JavaScript が、`POST /api/scores` に次の JSON を送った。返る文字はどれか。

```text
{"steps":15,"name":"ユウ"}
```

```java
public record Score(String name, int steps) {
}

@RestController
public class ScoreController {
    @PostMapping("/api/scores")
    public String add(@RequestBody Score score) {
        return score.name() + " は " + score.steps() + " 歩";
    }
}
```

## ヒント1

送られた JSON は、`@RequestBody` の引数に record として入る。どの値がどの部品に入るかは、何で決まるか（カード「URL とメソッドをつなぐ」）。

## 解説

JSON の値は、キーの名前で record の部品に入る。順番は関係ない。`name` は `ユウ`、`steps` は 15 で、`ユウ は 15 歩` が返る。
400 になるのは、`int` の部品のキーが無い（`steps` が無い、`"Steps"`）ときや、`@RequestBody` を付け忘れたとき。`String` の部品のキーを間違えると（`"Name"`）、400 にはならず、`name` が `null` のまま入る。405 は、URL は合うが GET と POST を取り違えたとき。POST は URL 欄からは送れないが、画面の JavaScript からは送れる。
