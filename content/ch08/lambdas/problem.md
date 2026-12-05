---
id: ch08.lambdas
rev: 1
type: card
title: する事を渡す ラムダ式
chapter: 8
part: 1
order: 10
concepts: [lambda, functional-interface, list-lambda]
minutes: 3
source: class
allowExtra:
  - api: 'Log#score'
    reason: 説明のコードの Log は、1つ目のコードと下の例（Example.java）で宣言している record
  - api: 'Log#hero'
    reason: 同じ
reviewed: true
---

## 説明

冒険の記録が、List にたまってきた。1件は、誰が・どの魔物を倒して・何点だったか。

```java
record Log(String hero, String monster, int score) {
}
```

「点数の低い記録を消す」「全部を1行ずつ出す」。こうした**する事**を、メソッドに渡せると短く書ける。する事を短く書いた式が **ラムダ式**。

```java
logs.removeIf(l -> l.score() < 30);
```

- `l -> l.score() < 30` … 「記録 `l` を受け取って、`l.score() < 30` を返す」。`->` の左が受け取る物（引数）、右が返す値。`forEach` に渡すラムダのように、右が値を返さず、する事だけのときもある
- 引数の型は書かなくてよい（List の中身の型から決まる）。名前は自由に付けてよい
- 2つ受け取るときは `(a, b) -> a + b`、何も受け取らないときは `() -> "やあ"`
- 右に文を2つ以上書くときは `{ }` で囲む。値を返すなら `return` を書く

**ラムダを渡す List のメソッド**

- `removeIf(条件)` … 1つずつラムダに渡して、`true` が返った物を消す
- `forEach(する事)` … 1つずつラムダに渡す。`logs.forEach(l -> System.out.println(l.hero()));`
- `List.of` で作った List は、あとから消せない（例外で止まる）。消したいときは `new ArrayList<>(List.of(…))` で、消せる List に写してから使う

**ラムダを入れておく型**

ラムダは変数にも入れられる。型は、受け取る物と返す物で決まる（`java.util.function` にある）。

- `Predicate<Log>` … Log を受け取って、`true`・`false` を返す（調べる）
- `Function<Log, String>` … Log を受け取って、String を返す（変える）
- `Consumer<Log>` … Log を受け取って、何も返さない（使う）
- `Supplier<String>` … 何も受け取らず、String を返す（作る）
- `BiFunction<Integer, Integer, Integer>` … 2つ受け取って、1つ返す

変数に入れたラムダは、そのまま `removeIf` などに渡せる。

下のコードは、30点より低い記録を消してから、残りを出す。`30` を `60` に変えてみる。
