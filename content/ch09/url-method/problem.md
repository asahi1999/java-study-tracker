---
id: ch09.url-method
rev: 1
type: quiz
title: どのメソッドが動く
chapter: 9
part: 2
order: 40
minutes: 2
choices:
  - all() が呼ばれる
  - one() が呼ばれ、n は 2
  - add() が呼ばれる
  - どれも呼ばれず、404 になる
answer: 1
reviewed: false
---

## 問題

アプリを起動して、ブラウザの URL 欄で `http://localhost:8080/api/items/2` を開いた。呼ばれるメソッドはどれか。

```java
@RestController
public class ItemController {
    private final List<String> items = new ArrayList<>(List.of("薬", "金貨", "鍵"));

    @GetMapping("/api/items")
    public List<String> all() {
        return items;
    }

    @GetMapping("/api/items/{n}")
    public String one(@PathVariable int n) {
        return items.get(n);
    }

    @PostMapping("/api/items")
    public String add(@RequestBody String item) {
        items.add(item);
        return item;
    }
}
```

## ヒント1

ブラウザの URL 欄で開くのは GET。`{n}` の部分には、URL のその場所の文字が入る。

## 解説

`/api/items/2` は `@GetMapping("/api/items/{n}")` に合う。`{n}` の場所の `2` が `@PathVariable int n` に入り、`one(2)` が呼ばれる。ブラウザには `鍵` が出る（0 から数えて2番目）。
`all()` は `/api/items` ちょうどの URL だけを受け持つ。`add()` は POST のときだけ呼ばれる。`{n}` は文字どおりの `{n}` ではなく、何かが入る場所の印なので、404 にはならない。
