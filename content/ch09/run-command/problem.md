---
id: ch09.run-command
rev: 1
type: quiz
title: 起動するコマンド
chapter: 9
part: 1
order: 20
minutes: 1
optional: true
choices:
  - java DungeonWebApplication.java
  - ./mvnw test
  - ./mvnw spring-boot:run
  - java Check.java
answer: 2
reviewed: false
---

## 問題

手元課題 p09 の `dungeon-web` のフォルダで、アプリを起動したままにして、ブラウザで `http://localhost:8080/` を開きたい。ターミナルで打つコマンドはどれか。

## ヒント1

カード「Spring Boot のプロジェクト」のコマンドの表を見る。テストを動かすものと、起動して動き続けるものがある。

## 解説

`./mvnw spring-boot:run` は、依存をそろえてコンパイルし、アプリを起動したままにする。止めるのは `Ctrl+C`。
`./mvnw test` はテストを動かして終わるので、ブラウザで開くころには止まっている。`java DungeonWebApplication.java` は Spring Boot の部品の場所を知らないので、コンパイルエラーになる。`java Check.java` は第8章までの手元課題の判定で、p09 のフォルダには無い。
