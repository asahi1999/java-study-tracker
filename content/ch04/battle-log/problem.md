---
id: ch04.battle-log
rev: 1
type: implement
title: ターン制の戦闘ログ
chapter: 4
part: 3
order: 80
concepts: [instance-method, while]
minutes: 3
goal: ゴブリンとの戦いのログが出る
showcase: true
source: class
judge:
  mode: output
  cases:
    - name: ゴブリンとの戦い
reviewed: false
---

## 問題

勇者ユウとゴブリンが戦う。`Hero` にも `Monster` にも、`attack(相手)` と、HP が残っているかを返す `isAlive()` がある。

`while` は、両方の HP が残っている間くりかえす。1ターンの中で、まずユウがゴブリンを攻撃する。ここまでは書いてある。

続けて、ゴブリンの番を書く。ゴブリンの HP が残っていれば、ゴブリンがユウを攻撃する。`// ここに書く（ゴブリンの番）` を書きかえる。できあがりはこうなる。

```text
ターン 1
ユウの攻撃！ ゴブリンに 7 のダメージ
ゴブリンの攻撃！ ユウに 5 のダメージ
ターン 2
ユウの攻撃！ ゴブリンに 7 のダメージ
ゴブリンの攻撃！ ユウに 5 のダメージ
ターン 3
ユウの攻撃！ ゴブリンに 7 のダメージ
ユウの勝ち！ 残り HP 20
```

## ヒント1

ユウの攻撃は `yu.attack(goblin)`。攻撃する側を `.` の左に、される側を `( )` の中に書く。

## ヒント2

ターン 3 で、ゴブリンの HP は 0 より下になる。倒れた魔物は攻撃しない。ゴブリンが攻撃する前に、`isAlive()` で調べる。

## ヒント3

`while` の条件は、ターンの始めにしか調べない。ターンの途中で倒れたかは、自分で `if` を書いて見る。

## 解説

`yu.attack(goblin);` のあと、`if (goblin.isAlive())` の中で `goblin.attack(yu);`。倒れたゴブリンは攻撃しない。
`if` を付けないと、ターン 3 で倒れたゴブリンが攻撃して、残り HP が 15 になる。`while` の条件はターンの始めにしか見ないため。
