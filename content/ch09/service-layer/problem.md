---
id: ch09.service-layer
rev: 1
type: card
title: 層に分ける
chapter: 9
part: 3
order: 70
concepts: [service-di]
minutes: 3
reviewed: false
---

## 説明

Web アプリは、役目ごとにクラスを分ける。分けた1つ1つを層という。

| 層         | 役目                                     | 付けるもの        |
| ---------- | ---------------------------------------- | ----------------- |
| Controller | URL を受けて、Service を呼び、結果を返す | `@RestController` |
| Service    | 仕事をする（覚える・選ぶ・並べる）       | `@Service`        |
| record     | 受け渡すデータ                           | 何も付けない      |

```java
public record Monster(String name, int hp) {
}

@Service
public class MonsterService {
    private final List<Monster> monsters = new ArrayList<>();

    public void add(Monster monster) {
        monsters.add(monster);
    }

    public List<Monster> strong() {
        return monsters.stream().filter(m -> m.hp() >= 10).toList();
    }
}

@RestController
public class MonsterController {
    private final MonsterService service;

    public MonsterController(MonsterService service) {
        this.service = service;
    }

    @GetMapping("/api/monsters/strong")
    public List<Monster> strong() {
        return service.strong();
    }
}
```

- Controller は `new MonsterService()` と書かない。コンストラクタの引数で受け取る（コンストラクタ注入）
- 起動のとき、Spring Boot が `@Service` のクラスを1つだけ `new` して、コンストラクタで受け取りたいクラスに渡す。これを DI（依存性の注入）という
- 1つだけなので、どの Controller にも同じ Service が渡る。覚えたデータは全部の URL で同じ
- Service は Spring Boot が無くても `new MonsterService()` で作って試せる。テストが書きやすい
- `@Service` を付け忘れると、起動のときに `required a bean of type '….MonsterService' that could not be found` と出て止まる（bean は Spring Boot が `new` して持っている物）
