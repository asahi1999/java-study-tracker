---
id: p04
rev: 1
chapter: 4
title: 勇者と魔物
source: class
mainFile: Battle.java
learnerFiles: [Battle.java, Hero.java, Monster.java]
stages:
  - id: hero
    n: 1
    title: Hero クラス
    file: Hero.java
    minutes: 20
    mode: tests
  - id: monster
    n: 2
    title: Monster とダメージ
    file: Monster.java
    minutes: 20
    mode: tests
  - id: battle
    n: 3
    title: 戦闘ループと勝ち負け
    file: Battle.java
    minutes: 20
    mode: tests
reviewed: true
---

## 段階1

勇者のクラス `Hero` を作ります。書くファイルは `Hero.java` です。

この課題は、現場と同じく、クラスごとにファイルを分けています（`Hero.java`・`Monster.java`・`Battle.java`）。`main` は `Battle.java` の `public static void main(String[] args)` です。フィールド・ゲッター・メソッドの形は、もう書いてあります。`// ここに書く`・`// ここを書きかえる` のところを書きます。

- コンストラクタ … 名前・最大 HP・攻撃の力を受け取る。最初の HP は最大 HP と同じ
- `isAlive()` … HP が残っている（0 より大きい）なら `true`
- `damage(amount)` … HP を `amount` だけ減らす。0 より下にはしない
- `toString()` … 次の形の文字列を返す。バーは第1章の手元課題と同じで、`=` の数は「HP × 10 ÷ 最大 HP」（切り捨て）、残りは `-`

```text
アサヒ HP [=======---] 21/30
```

## 段階1 ヒント1

コンストラクタの引数とフィールドは、同じ名前（`name` など）です。フィールドのほうには `this.` を付けます。`hp` は引数に無いので、`maxHp` を入れます。

## 段階1 ヒント2

「0 より下にしない」は、`Math.max(減らしたあとの HP, 0)` で書けます。第4章の「守る・見せる・共有する」の `damage` と同じです。

## 段階1 ヒント3

`toString` では、まず `=` の数を変数に入れます（`hp * 10 / maxHp`）。`-` の数は `10 - その数` です。どちらも `repeat` で並べ、名前・`" HP ["`・`"] "`・`hp`・`"/"`・`maxHp` と `+` でつなぎます。

## 段階2

魔物のクラス `Monster` を仕上げます。書くファイルは `Monster.java` です。魔物には「守り」`defense` があります。

- コンストラクタ … 名前・最大 HP・攻撃の力・守りを受け取る。最初の HP は最大 HP と同じ
- `defend(attackPower)` … 攻撃を受ける。ダメージは「攻撃の強さ − 守り」で、最低 1。HP をダメージの分だけ減らし（0 より下にはしない）、ダメージを返す
- `attack(target)` … 勇者 `target` を攻撃する。ダメージは魔物の力 `power` そのまま。勇者の `damage` を呼び、ダメージを返す

`toString` はもう書いてあります（勇者と同じ形）。コンストラクタを書くまでは、`toString` が `ArithmeticException`（0 で割った）で止まります。

勇者の `attack` は、`Hero.java` にもう書いてあります。魔物の `defend` を呼ぶだけなので、`defend` を書くと勇者も攻撃できるようになります。

```text
守り 4 のスライムに、力 10 の勇者が攻撃 → 6 のダメージ
守り 4 のスライムに、力 3 の勇者が攻撃  → 1 のダメージ（最低 1）
```

## 段階2 ヒント1

コンストラクタは、段階1の `Hero` とほとんど同じです。`defense` が1つ増えます。

## 段階2 ヒント2

`defend` は3行です。ダメージを計算して変数に入れる → HP を減らす → ダメージを返す。「最低 1」は `Math.max(…, 1)` で書けます。

## 段階2 ヒント3

`attack` の中では、勇者の HP を直接変えられません（`private`）。勇者の `damage` メソッドに `power` を渡して呼び、そのあと `power` を返します。

## 段階3

勇者と魔物を戦わせます。書くファイルは `Battle.java` の `fight` です。1行目の「〇〇があらわれた！」は、もう書いてあります。

- どちらかがたおれるまで、ターンをくりかえす。ターンの始めに `ターン 1` のように番号を出す
- 1ターンの中では、まず勇者が攻撃する。魔物がまだ残っていれば、魔物が攻撃する
- 攻撃のたびに `アサヒの攻撃！ スライムに 6 のダメージ` の形で出す（ダメージは `attack` の戻り値）
- 終わったら、勝ちなら `スライムをたおした！ ` に続けて勇者の `toString`、負けなら `アサヒはたおれた…`

`main` では、アサヒがスライムとゴーレムに続けて挑みます。ターミナル（Terminal → New Terminal）で `java Battle.java` と打つと動きます（`main` は判定に使わないので、魔物の強さを変えて試せます）。最後はこうなります。

```text
ターン 6
アサヒの攻撃！ ゴーレムに 4 のダメージ
ゴーレムをたおした！ アサヒ HP [----------] 1/30
```

## 段階3 ヒント1

くりかえしは `while` で、条件は「勇者も魔物も `isAlive()`」です。ターンの番号は、`while` の前に `int turn = 1;` を作り、1ターンの最後で1増やします。

## 段階3 ヒント2

魔物の攻撃の前に `if (monster.isAlive())` を付けます。`while` の条件はターンの始めにしか調べないので、付けないと、たおれた魔物が攻撃します。

## 段階3 ヒント3

勝ち負けは、`while` を抜けたあとに `if (hero.isAlive())` で分けます。勇者を文字列とつなぐと、`toString` が呼ばれます。

## まとめ

勇者と魔物をクラスにして、ファイルを分け、ターン制の戦いができました。`Hero` と `Monster` は、ほとんど同じことを書いています。第5章では、共通の部分を親のクラスにまとめ、動き方の違う魔物を作ります。
