# 公開の手順（v2 を main に反映する）

- 元: [03-design.md](03-design.md) 13章 フェーズ6、3-3（v1 からの移行）、12-3（公開）
- **公開（main への反映）は、利用者が決めてから行う。** revamp ブランチは公開されない
- 公開の仕組み: `main` に push すると CI（`.github/workflows/ci.yml`）が動き、成功したら Deploy（`.github/workflows/deploy.yml`）が `npm run build` して GitHub Pages に公開する。CI が落ちたら公開されない
- 公開先: https://asahi1999.github.io/java-study-tracker/ （v1 と同じ URL）

## 0. 公開の前に確かめること（作業する人）

- [ ] revamp で、すべての検査が通る: `npm run lint`・`format:check`・`typecheck`・`npm test`・`build`・`teavm:verify`・`test:teavm`・`e2e`・`workspace:verify`・`content:verify`
- [ ] 公開する教材が全部 `reviewed: true`（未レビューのものは本番に出ない。手元課題の zip にも入らない）
- [ ] `origin/revamp` に push して、GitHub Actions の CI（check・content・e2e）が通る
  - 手元では確かめられないもの: `actions/setup-java` の `java-version-file`、ubuntu での content-verify・test:teavm の時間（06-impl-notes.md の「未確認のまま」）
  - content ジョブの時間を Actions の画面で見る。main への最初の push では revamp のキャッシュを読めないので全問（約164件）を動かす。上限は 40分（`ci.yml`）。revamp の CI で「前に通った結果 0 件」の実行が見つからなければ、`content-verify` の行の数（OK と SKIP の割合）から全問のときの時間を見積もる。40分に近ければ、main に反映する前に上限を上げる
  - 検証が途中で落ちても、通った分はキャッシュに保存される（`actions/cache/save` を `if: always()`）。もう一度流せば、残りだけを動かす
  - 実行時間の検査は CI だけ `JQ_SPEED_DIVISOR=2`（timeoutMs の 1/2 まで）。手元は 1/3
- [ ] `main` が revamp に含まれている（`git log --oneline revamp..main` が空）。空でなければ、先に revamp に main を取り込んで検査し直す

## 1. 利用者がやること（順番どおりに）

| 順番 | やること                                                                                  | 場所                                  | 確かめること                                                                                       |
| ---- | ----------------------------------------------------------------------------------------- | ------------------------------------- | -------------------------------------------------------------------------------------------------- |
| 1    | v1 の設定画面で「エクスポート」し、JSON（`java-study-tracker-YYYY-MM-DD.json`）を保管する | 本番の URL（まだ v1）                 | ファイルが保存された。**公開のあとは v1 の画面に戻れないので、必ず先にやる**                       |
| 2    | （予行）1 のファイルを、v2 の設定画面の「インポート」で読み込む                           | 開発サーバー（`localhost:5179`）の v2 | 「記録」→「旧記録」に v1 のログ・メモ・URL・バッジが出る                                           |
| 3    | v2 の設定画面で「エクスポート」する（`java-study-tracker-v2-YYYY-MM-DD.json`）            | 開発サーバーの v2                     | 開発サーバーで最後に学んだあとに書き出す。これより後に開発サーバーで学んだ分は、本番に移らない     |
| 4    | main に反映する（下の「2. main への反映」）                                               | ターミナル                            | GitHub Actions で CI と Deploy が両方成功する                                                      |
| 5    | 本番の URL を Chrome で開く（再読み込みしても v1 のままなら、もう一度再読み込み）         | 本番の URL                            | v2 の画面が出る。v1 の記録があれば「v1 の学習記録 ◯時間を『旧記録』に引き継ぎました」と1回だけ出る |
| 6    | 自動の移行を確かめる                                                                      | 本番の「記録」→「旧記録」、設定画面   | 旧記録に v1 のメモが出る。設定の「データ」に移行の状態が出る                                       |
| 7    | 3 のファイルを、本番の v2 の設定画面で「インポート」する                                  | 本番の URL                            | 件数の確認のあと、ホームの「次の1ステップ」が開発サーバーの続きになる。レベル・図鑑・作品も同じ    |
| 8    | Java の準備を待つ。PWA としてインストールし、Dock に置く（アプリの「準備の手順」）        | 本番の URL                            | 設定の「Java 実行環境」が準備完了・オフライン用に保存済みになる。小問を1つ実行して松明がともる     |

- 6 で「v1 の記録を読み込めませんでした」の帯が出たら: 1 のファイルを本番の v2 でインポートする（v1 形式のファイルは旧記録として読み込まれる）
- 7 で読み込むファイルに旧記録が無ければ、6 で移した旧記録は残る。2 の予行をしたあとのファイルなら旧記録も入っているので、それで置き換わる（中身は同じ v1 の記録）
- 開発サーバーの記録はそのまま残る（消さない）。公開のあとは本番で学ぶ
- v1 の DB（`java-study-tracker`）は v2 が読むだけで、消さない

## 2. main への反映

`main` は revamp の祖先なので、そのまま取り込める。あとで戻しやすいように、マージのコミットを作る（`--no-ff`）。

```bash
git switch main
git pull --ff-only origin main
git merge --no-ff revamp -m "merge: v2（Java ダンジョン工房）を公開する"
git push origin main
git switch revamp
```

- push すると CI → Deploy の順に動く。GitHub の Actions の画面で、両方が成功したことを確かめる
- あわせて「手元課題 p09（Spring Boot）」のワークフロー（`content-spring.yml`）も成功していることを確かめる。これは公開を止めない（落ちても Deploy は動く）ので、見落とさないように
- Deploy は Actions の画面から手動でも動かせる（`workflow_dispatch`）
- 公開されたあと、公開URL で次を確かめる
  - 画面が出る。コンソールに CSP の違反が出ていない
  - 小問を1つ実行できる（teavm-javac の初回のダウンロード。GitHub Pages が `.wasm` を gzip で返すかは、ここで初めて分かる）
  - 手元課題の zip（`java-quest/java-quest.zip`）を落とせる
  - ライセンスの画面の「このアプリ」の LICENSE のリンク（`…/blob/main/LICENSE`）が開ける。LICENSE は revamp にしか無いので、main に反映するまでは 404 になる（反映の前に公開の URL を案内しない）

## 3. 問題が出たときの戻し方

### CI が落ちた（まだ公開されていない）

- Deploy は動かないので、本番は v1 のまま
- revamp で直して検査を通し、もう一度 2 の手順で反映する

### 公開したあとに、使えないほどの問題が見つかった

- v1 には Service Worker が無い。マージを取り消すだけでは、v2 の Service Worker が残って、v1 を公開し直しても **v2 の画面が出続ける**（v2 の SW が `index.html` を事前キャッシュから返すため。`sw.js` が 404 になっても Chrome は登録を外さない。実際に再現した）
- そこで、取り消すコミットと同じ push で、v2 と同じ URL（`/java-study-tracker/sw.js`）に「自己破棄の Service Worker」を置く。v1 のページは v2 の SW に隠れて読まれないので、`sw.js` を置き換えるのが唯一の確実な口

1. 書きかけや記録を守るため、本番の v2 の設定画面で「エクスポート」しておく（開ければ）
2. マージを取り消すコミットを作り、同じブランチで自己破棄の `sw.js` を v1 の `public/sw.js` に置いてコミットし、まとめて push する（CI → Deploy で v1 が公開し直される）

   ```bash
   git switch main
   git pull --ff-only origin main
   git revert -m 1 <マージのコミット>
   # revert のあとの作業ツリーには v2 の docs/ が無いので、revamp から取り出す
   git show revamp:docs/revamp/rollback/sw.js > public/sw.js
   git add public/sw.js
   git commit -m "fix: v2 の Service Worker を外す sw.js を置く"
   git push origin main
   ```

   - `public/sw.js` の中身（[rollback/sw.js](rollback/sw.js) と同じ）。消すキャッシュは `java-study-tracker` で始まるものだけ（同じオリジン `asahi1999.github.io` のほかのサイトのキャッシュは消さない）。IndexedDB には触らない。v1 の lint（`/* global */` の行）と整形を通ることを確かめてある

   ```js
   /* global self, caches */
   self.addEventListener('install', () => self.skipWaiting());
   self.addEventListener('activate', (event) => {
     event.waitUntil(
       (async () => {
         const keys = await caches.keys();
         await Promise.all(
           keys.filter((k) => k.startsWith('java-study-tracker')).map((k) => caches.delete(k)),
         );
         await self.registration.unregister();
         const clients = await self.clients.matchAll({ type: 'window' });
         for (const c of clients) c.navigate(c.url);
       })(),
     );
   });
   ```

3. 本番で v1 の画面に戻ったことを確かめる
   - 本番の URL を開く。**1回目の読み込みで v1 の画面になる**（ならなければもう1回再読み込みする）。DevTools の「Application」→「Service workers」に登録が無く、「Cache storage」に `java-study-tracker` で始まるキャッシュが無い
   - v1 のデータは v2 が書き込んでいないので、そのまま v1 で見られる
   - v2 で学んだ記録は v2 の DB（`java-study-tracker-v2`）に残る（v1 からは見えない）。1 のファイルもある
   - 予備（自己破棄の `sw.js` が効かないとき）: Chrome の DevTools →「Application」→「Service workers」で「Unregister」し、「Cache storage」の `java-study-tracker` で始まるキャッシュを消してから再読み込みする。**「サイトデータを削除」は IndexedDB の記録まで消えるので使わない**
4. 直したら、revamp で直して、もう一度 2 の手順で反映する
   - revert したマージを取り込み直すときは、revert のコミットをさらに revert してから merge する
   - **merge の前に main の `public/sw.js` を消す**（`git rm public/sw.js` してコミット）。main だけで足したファイルなので、revamp を merge しても残り、vite-plugin-pwa が作る `sw.js` と同じ名前でぶつかる

- 予行（2026-12-06、手元）: v2 の `dist/` を配って SW の管理下にする → 同じ URL の配信を「v1 の main のビルド＋上の `public/sw.js`」に替える → 1回目の再読み込みで v1 の画面（題名 Java Study Tracker）になり、登録 0件・キャッシュ 0件。IndexedDB の `java-study-tracker`・`java-study-tracker-v2` は両方残った（GitHub Pages と同じ `/java-study-tracker/` の下、`cache-control: max-age=600`、Playwright の Chromium）

### 小さな問題（v2 のままでよい）

- revamp で直して検査を通し、2 の手順で反映する。利用者には「更新があります［更新する］」が出る
