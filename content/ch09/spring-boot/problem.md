---
id: ch09.spring-boot
rev: 1
type: card
title: Spring Boot のプロジェクト
chapter: 9
part: 1
order: 10
concepts: [spring-boot]
minutes: 3
allowExtra:
  - api: 'SpringApplication.run'
    reason: 説明のコードの、Spring Boot の入口（手元課題のみの API。02-requirements.md 8-1）
reviewed: true
---

## 説明

Spring Boot は、Java で Web アプリを作る道具（フレームワーク）。現場の Java の仕事でよく使われる。

この章で作るのは、ブラウザで遊べるダンジョン。マップやランキングを返す部分（API）を、Spring Boot で書く。

**フォルダ**（手元課題 p09 の `dungeon-web`。Spring Initializr という公式のサイトで作る形と同じ）

```text
dungeon-web/
  pom.xml               … 使う部品（依存）と Java の版
  mvnw                  … Maven Wrapper（下の表）
  src/main/java/…       … アプリのコード
  src/main/resources/   … 設定と、配る画面（static/index.html）
  src/test/java/…       … テストのコード
```

**入口のクラス**

```java
@SpringBootApplication
public class DungeonWebApplication {
    public static void main(String[] args) {
        SpringApplication.run(DungeonWebApplication.class, args);
    }
}
```

- `@SpringBootApplication` のような `@` で始まる印を、アノテーションという。第4章の `@Override` と同じ形。クラスやメソッドに付けて、Spring Boot に役目を伝える
- `SpringApplication.run` が、Web のサーバーを起動する。同じフォルダとその下のフォルダのクラスを探して、アノテーションを見て組み立てる
- ファイルの1行目の `package com.example.dungeon;` は、クラスの住所（フォルダ `com/example/dungeon` と同じ）。ひな形に書いてあるので、消さない

**コマンド**（`dungeon-web` のフォルダで打つ）

| コマンド                 | すること                                            |
| ------------------------ | --------------------------------------------------- |
| `./mvnw spring-boot:run` | 起動して、止めるまで動き続ける（`Ctrl+C` で止める） |
| `./mvnw test`            | テストを動かして終わる                              |

- Maven は、依存をダウンロードしてコンパイルする道具。`mvnw`（Maven Wrapper）は、Maven を入れていなくても、最初に Maven ごと取ってくる。最初の1回は数分かかる
- 起動したら、ブラウザで `http://localhost:8080/` を開く。8080 はポートの番号（同じパソコンの中の、アプリの窓口の番号）

ブラウザの中の Java では、Spring Boot は動かない。この章の小問は、コードを読んで答えるクイズと、Spring を使わない部分の実装。本物は手元課題 p09 で動かす。
