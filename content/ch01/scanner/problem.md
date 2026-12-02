---
id: ch01.scanner
rev: 1
type: card
title: Scanner で入力を読む
chapter: 1
part: 5
order: 160
concepts: [scanner]
minutes: 2
source: compact
stdin: "ユウ\n7 こんぼう\n"
reviewed: true
---

## 説明

プログラムの外から渡す値を「入力」という。入力は `Scanner` で読む。

```java
Scanner sc = new Scanner(System.in);
```

- `sc.nextLine()` … 1行をまるごと、文字列で読む
- `sc.nextInt()` … 次の整数を1つ読む。空白か改行までが1つ
- `sc.next()` … 次の単語（空白か改行まで）を、文字列で読む
- 読むたびに、入力の先へ進む。入力の順番どおりに、上から読む

この画面では、入力は問題が渡す。コードの下の「入力」に出る。手で打つ欄は無い。

`Scanner` は `main` の中で1回だけ作る。`void main()` の形では、`import` を書かずにそのまま使える（第4章で習う `public class` の形では、ファイルの先頭に `import java.util.Scanner;` が要る）。

下のコードの `String weapon = sc.next();` を `int weapon = sc.nextInt();` に変えてみる。`こんぼう` は整数ではないので、`InputMismatchException`（入力の形が合わない）で止まる。
