# THIRD_PARTY_NOTICES（jq-shim 1）

このフォルダの `compile-classlib-teavm.jq.bin` は、teavm-javac 0.17.0-pg4 の `compile-classlib-teavm.bin` を直したもの（直したことは [SOURCE.md](SOURCE.md)）。元のファイルと同じく、次のソフトウェアを含む。

| ソフトウェア                   | ライセンス                                                 |
| ------------------------------ | ---------------------------------------------------------- |
| TeaVM 0.17.0（Alexey Andreev） | Apache License 2.0                                         |
| OpenJDK（jdk25u）の型の情報    | GNU General Public License v2 with the Classpath Exception |

- ライセンスの本文・TeaVM の NOTICE・ソースの場所は、teavm-javac の告知（`../../teavm-javac/0.17.0-pg4/THIRD_PARTY_NOTICES.md`・`SOURCE.md`）と同じ
- `shim-classes.bin` と、`compile-classlib-teavm.jq.bin` の中の代わりの `Scanner`・`InputMismatchException` は、このリポジトリのコード（`java/shim/`）から作ったもの
