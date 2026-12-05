---
id: ch09.record-json
rev: 1
type: quiz
title: record は JSON になる
chapter: 9
part: 2
order: 50
minutes: 1
choices:
  - Hero[name=ミナ, hp=24, maxHp=30]
  - '{"name":"ミナ","hp":24,"maxHp":30}'
  - '{"Hero":{"name":"ミナ","hp":24,"maxHp":30}}'
  - '["ミナ",24,30]'
answer: 1
reviewed: false
---

## 問題

`GET /api/hero` で返る中身はどれか。

```java
public record Hero(String name, int hp, int maxHp) {
}

@RestController
public class HeroController {
    @GetMapping("/api/hero")
    public Hero hero() {
        return new Hero("ミナ", 24, 30);
    }
}
```

## 解説

`@RestController` のメソッドが record を返すと、Spring Boot が JSON に変える。部品の名前がキー、部品の値が値になる。型の名前（`Hero`）は入らない。
`Hero[name=ミナ, hp=24, maxHp=30]` は、record を `println` したときの形（第4章の `toString`）。JSON ではない。`[ … ]` は List を返したときの形。
