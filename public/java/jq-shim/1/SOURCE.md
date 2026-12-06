# jq-shim 1 の作り方（直したファイルの告知）

ブラウザの javac に見せる標準ライブラリ（クラスの型の情報）を、teavm-javac の配布物から作り直したもの。
**teavm-javac の配布物（`../../teavm-javac/0.17.0-pg4/`）そのものは直していない。** このフォルダのファイルだけが、直したもの。

## ファイル

| ファイル                        | 元のファイル                                                         | 変えたこと                                                                                                                                                                                                                                |
| ------------------------------- | -------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `compile-classlib-teavm.jq.bin` | `../../teavm-javac/0.17.0-pg4/compile-classlib-teavm.bin`            | `org/teavm/` で始まるクラス（377件。学習者の Java から JavaScript を呼べる TeaVM の内部の API）を除き、`java/util/Scanner`・`java/util/InputMismatchException` をこのリポジトリのものにした（同じ名前のクラスが元にあれば除いてから足す） |
| `shim-classes.bin`              | なし（このリポジトリの `java/shim/` を JDK 25 でコンパイルしたもの） | 代わりの `Scanner`・`InputMismatchException`。TeaVM に渡す                                                                                                                                                                                |

- 作り方: `npm run classlib:patch`（`scripts/classlib-patch.ts`。JDK 25 が要る）。作り直したものが同梱のものと一致するかは `npm run classlib:verify`（CI の content ジョブ）で確かめる
- 作った日: 2026-11-28（コミット aa3ed63 で最初に入れた）
- `SHA256SUMS` と `npm run teavm:verify` で中身を確かめる（この `.md` は照合の外）

## ライセンス

- `compile-classlib-teavm.jq.bin` は、元のファイルと同じく TeaVM（Apache License 2.0）と OpenJDK の型の情報（GNU General Public License v2 with the Classpath Exception）を含む。告知は [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)
- Apache License 2.0 の 4(b)・GPLv2 の 2(a) にしたがい、上の表で「変えたこと」を示す
