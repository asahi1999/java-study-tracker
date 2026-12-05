---
id: ch09.rest-controller
rev: 1
type: card
title: URL とメソッドをつなぐ
chapter: 9
part: 2
order: 30
concepts: [rest-controller]
minutes: 3
reviewed: false
---

## 説明

ブラウザや画面の JavaScript は、URL を開いてデータをもらう。どの URL でどのメソッドを呼ぶかを、アノテーションで決める。

```java
public record Monster(String name, int hp) {
}

@RestController
public class MonsterController {
    private final List<Monster> monsters = List.of(new Monster("スライム", 5), new Monster("ゴブリン", 12));

    @GetMapping("/api/greeting")
    public String greeting() {
        return "魔物図鑑へようこそ";
    }

    @GetMapping("/api/monsters/{id}")
    public Monster monster(@PathVariable int id) {
        return monsters.get(id);
    }

    @PostMapping("/api/echo")
    public Monster echo(@RequestBody Monster monster) {
        return monster;
    }
}
```

- `@RestController` … クラスに付ける。このクラスのメソッドが URL を受け持つ。起動のときに Spring Boot が見つけて `new` しておく（自分では `new` しない）
- `@GetMapping("/api/greeting")` … `GET /api/greeting` が来たら、このメソッドを呼ぶ。ブラウザの URL 欄で開くのは GET
- 戻り値が、返す中身になる。`String` はその文字のまま（`魔物図鑑へようこそ`）
- record を返すと JSON になる。部品の名前がキーになる。`/api/monsters/1` は `{"name":"ゴブリン","hp":12}`。List は `[ … ]` で囲んだ並び
- `{id}` と `@PathVariable int id` … URL の一部を引数で受け取る。`/api/monsters/0` なら `id` は 0
- `@PostMapping` … データを送る POST を受け持つ。送られた JSON は、`@RequestBody` を付けた引数に record として入る。キーの名前で部品に入る
- 合うメソッドが無い URL は 404（Not Found）。URL は合うが GET と POST を取り違えると 405。メソッドの中で例外が出ると 500

コードを変えたら、アプリを起動し直す（`Ctrl+C` で止めて、もう一度 `./mvnw spring-boot:run`）。
