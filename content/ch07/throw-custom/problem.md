---
id: ch07.throw-custom
rev: 1
type: card
title: 自分で例外を投げる
chapter: 7
part: 3
order: 80
concepts: [throw, custom-exception, checked-exception]
minutes: 3
source: class
reviewed: true
---

## 説明

`"-5"` は数として読めるので、`parseInt` は例外を起こさない。でも、HP が -5 のセーブデータは壊れている。こういうときは、自分で例外を起こす。これを、例外を**投げる**という。

```java
throw new IllegalArgumentException();
```

- `throw` の後ろに、`new` で作った例外を書く。そこから先は動かず、例外を捕まえる catch を探しに行く
- Java にもともとある例外: `IllegalArgumentException`（引数がおかしい）・`IllegalStateException`（今の状態ではできない）など

**独自の例外**

`Exception` を受けつぐと、自分の例外のクラスを作れる。フィールドに、何が壊れていたかを持たせられる。

```java
class BrokenSaveException extends Exception {
    int lineNo;

    BrokenSaveException(int lineNo) {
        this.lineNo = lineNo;
    }
}
```

**検査例外と非検査例外**

- `RuntimeException` の子（`NumberFormatException` など）は**非検査例外**。捕まえなくても、コンパイルは通る
- それ以外の `Exception` の子（上の `BrokenSaveException` など）は**検査例外**。投げるかもしれないメソッドには、`( )` の後ろに `throws 例外の型` を書く
- 検査例外を投げるかもしれないメソッドを呼ぶ側は、try と catch で捕まえるか、自分にも `throws` を書く。どちらも無いと、コンパイルエラーになる

**呼んだ側へ伝わる**

メソッドの中で捕まえなかった例外は、そのメソッドをそこで終わらせて、呼んだ側へ伝わる。呼んだ側の catch が捕まえる。

下のコードは、セーブデータの HP を読む。`readHp` の `throws BrokenSaveException` を消して、出るエラーを見てみる。`throw` の文のほかに、`main` の catch にも「この try の中では投げられない」というエラーが出る。
