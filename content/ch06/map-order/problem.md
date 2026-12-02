---
id: ch06.map-order
rev: 1
type: predict
title: 並ぶ順番は？
chapter: 6
part: 2
order: 70
concepts: [map, linked-hash-map]
minutes: 2
source: class
inputMode: choice
choices:
  - "{コウモリ=1, ゴブリン=1, スライム=2}\n{スライム=2, コウモリ=1, ゴブリン=1}\n"
  - "{スライム=2, コウモリ=1, ゴブリン=1}\n{コウモリ=1, ゴブリン=1, スライム=2}\n"
  - "{コウモリ=1, ゴブリン=1, スライム=2}\n{コウモリ=1, スライム=2, ゴブリン=1}\n"
reviewed: false
---

## 問題

出会った魔物を、`TreeMap` と `LinkedHashMap` の両方で数えた。`println` で Map を出すと、`{キー=値, …}` の形で出る。このコードを実行すると、何が出るか。選ぶ。

## ヒント1

`TreeMap` はキーの順、`LinkedHashMap` は入れた順。2回目のスライムは、もうあるキーへの `put`。

## 解説

`TreeMap` はキーの順なので、コウモリ・ゴブリン・スライム（カタカナの五十音順）。`LinkedHashMap` は、初めて入れた順のスライム・コウモリ・ゴブリン。
もうあるキーに `put` しても、値が替わるだけで、並びの場所は動かない。だから2回目のスライムは後ろに回らない。
