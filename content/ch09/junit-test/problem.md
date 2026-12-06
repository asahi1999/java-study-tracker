---
id: ch09.junit-test
rev: 1
type: quiz
title: 落ちたテストを読む
chapter: 9
part: 4
order: 110
minutes: 2
choices:
  - top3 が、歩数の少ない順に並べていない
  - テストの書き方が逆（assertEquals の期待と実際が逆）
  - top3 が2件を返していない
  - ScoreService に @Service が付いていない
answer: 0
allowExtra:
  - api: 'ScoreService#top3'
    reason: 前の部品で書いた ScoreService のメソッド（このコードでは宣言していない）
  - api: 'Score'
    reason: 前の部品の record Score（このコードでは宣言していない）
reviewed: true
---

## 問題

JUnit（Java のテストの道具）で書いたテスト。p09 の Spring Boot には JUnit 6 が入るが、書き方は JUnit 5 と同じ。`@Test` を付けたメソッドを、`./mvnw test` が1つずつ動かす。`assertEquals(期待する値, 実際の値)` は、2つが等しくなければ、そこでテストを落とす。

```java
class ScoreServiceTest {
    @Test
    void top3() {
        ScoreService service = new ScoreService();
        service.add(new Score("ユウ", 40));
        service.add(new Score("ミナ", 25));

        assertEquals(2, service.top3().size());
        assertEquals("ミナ", service.top3().get(0).name());
    }
}
```

`./mvnw test` で、このテストが落ちた。メッセージに次の1行があった。

```text
expected: <ミナ> but was: <ユウ>
```

分かることはどれか。

## ヒント1

`expected` が期待（1つ目の引数）、`but was` が実際（2つ目の引数）。落ちたのは、2つの `assertEquals` のどちらか。

## 解説

`ミナ` を期待したのは2つ目の `assertEquals`。1つ目（件数が 2）は通ったので、2件は返している。先頭が `ユウ`（40歩）なので、`top3` は歩数の少ない順に並べていない（並べ忘れか、多い順）。
テストは「準備する（`new` と `add`）→ 呼ぶ → 確かめる」の形で、期待を先に書いている。このテストは `ScoreService` を自分で `new` するので、Spring Boot も `@Service` も使わない。
