---
id: ch04.attack-method
rev: 1
type: implement
title: 勇者の攻撃
chapter: 4
part: 3
order: 70
concepts: [instance-method, field]
minutes: 3
goal: 勇者がスライムを攻撃する
source: class
judge:
  mode: output
  cases:
    - name: 2回の攻撃
reviewed: true
---

## 問題

`Hero` と `Monster` は、どちらも `name`・`hp`・`power`（攻撃）を持つ。`Hero` のメソッド `attack(Monster target)` を書く。

- 相手 `target` の HP を、勇者の攻撃 `power` だけ減らす
- `ユウの攻撃！ スライムに 6 のダメージ` の形で1行出す

`// ここに書く` を書きかえる。`main` では、ユウがスライムを2回攻撃する。できあがりはこうなる。

```text
ユウの攻撃！ スライムに 6 のダメージ
ユウの攻撃！ スライムに 6 のダメージ
スライムの HP 0
ユウの HP 30
```

## ヒント1

このメソッドの中で、`hp`・`name`・`power` とだけ書くと、勇者（`yu`）のフィールドになる。

## ヒント2

スライムのフィールドは、引数の名前を付けて `target.hp` のように書く。

## ヒント3

減らすのは相手の HP。`target.hp` から自分の `power` を引いて、`target.hp` に入れ直す。出す行は、自分の `name`・`target.name`・`power` を `+` でつなぐ。

## 解説

`target.hp = target.hp - power;` で、相手の HP を自分の攻撃のぶん減らす。名前は、攻撃する側が `name`、される側が `target.name`。
`hp = hp - power;` と書くと、勇者が自分の HP を減らしてしまう。`yu.attack(slime)` の中では、`.` の左の `yu` が「自分」になる。
