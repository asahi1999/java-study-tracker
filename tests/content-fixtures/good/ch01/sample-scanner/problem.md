---
id: ch01.sample-scanner
rev: 1
type: implement
title: 見本の入力
chapter: 1
part: 1
order: 20
concepts: [method]
minutes: 2
source: compact
stdin: "勇者\n3\n"
judge:
  mode: output
  cases:
    - name: 勇者と3
      stdin: "勇者\n3\n"
    - name: スライムと10
      stdin: "スライム\n10\n"
reviewed: true
---

## 問題

名前と数を入力で受け取り、「名前: 数の2倍」を出す（Scanner の見本）。

## ヒント1

new Scanner(System.in) で読む。

## ヒント2

名前は nextLine、数は nextInt。

## ヒント3

2倍は * 2。

## 解説

入力は問題が渡す。
ケースごとに違う入力で動く。
