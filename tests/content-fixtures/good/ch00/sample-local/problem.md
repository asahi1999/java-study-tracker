---
id: ch00.sample-local
rev: 1
type: fill
title: 見本の手元だけの問題
chapter: 0
part: 2
order: 900
concepts: [println]
minutes: 2
source: compact
runtime: local
judge:
  mode: output
  cases:
    - name: 乱数
allowExtra:
  - api: new
    reason: 見本（runtime local は teavm で動かさないことを確かめる）
  - api: new Random
    reason: 同上
  - api: Random#nextInt
    reason: 同上
reviewed: false
---

## 問題

乱数を1つ出す（手元で実行する見本）。

## ヒント1

Random を使う。

## ヒント2

種は 42。

## ヒント3

nextInt(100) を出す。

## 解説

teavm と JDK で乱数の列が違うので、手元で動かす。
この問題は teavm では確かめない。
