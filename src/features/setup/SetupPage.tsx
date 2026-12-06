// 準備の手順（#/setup。F-SETUP-1、02-requirements.md 4-1）。
// Chrome でアプリとしてインストール → Dock に置く → 手元の準備（JDK 25・VS Code・作業フォルダ）
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { promptInstall, useInstallPrompt } from '@/app/install';
import { useServices } from '@/app/services';
import { buttonClass } from '@/components/game/buttonStyles';
import { zipUrl } from '@/features/project/ProjectPage';
import { isChrome, isStandalone } from '@/lib/browser';

const panel = 'notch-2 border-2 border-line bg-panel p-6';

function Code({ children }: { children: string }) {
  return <code className="bg-panel-2 px-1.5 py-0.5 font-mono text-code-sm">{children}</code>;
}

export function SetupPage() {
  const { content } = useServices();
  const install = useInstallPrompt();
  const [note, setNote] = useState('');
  const standalone = isStandalone();
  const chrome = isChrome();
  const p00 = content.course.projects?.find((p) => p.chapter === 0) ?? null;

  useEffect(() => {
    document.title = '準備の手順 - Java ダンジョン工房';
  }, []);

  const onInstall = async () => {
    const ok = await promptInstall();
    setNote(ok ? 'インストールしました。次は Dock に置きます。' : '');
  };

  return (
    <div className="grid max-w-[760px] gap-6">
      <header>
        <h1 className="font-display text-display-m">準備の手順</h1>
        <p className="mt-1 text-sm text-ink-dim">
          1回だけの準備です。1と2は約1分、3は手元課題を始めるときに約10分。
        </p>
      </header>

      <section aria-labelledby="setup-install" className={panel}>
        <h2 id="setup-install" className="font-display text-display-s">
          1. Chrome でアプリとしてインストール
        </h2>
        {standalone || install.installed ? (
          <p className="mt-3 text-sm font-bold text-moss">
            インストール済みです（いま、アプリとして開いています）。
          </p>
        ) : !chrome ? (
          <p className="mt-3 text-sm">
            このアプリは Chrome で使います。Chrome でこのページを開いてから、続きを進めます。
          </p>
        ) : null}
        <ol className="mt-3 grid list-decimal gap-2 pl-5 text-sm">
          <li>このページを Chrome で開きます。</li>
          <li>
            {install.canPrompt ? (
              <>
                下の［インストールする］を押します。
                <span className="mt-2 block">
                  <button
                    type="button"
                    onClick={() => void onInstall()}
                    className={buttonClass('primary', 'md')}
                  >
                    インストールする
                  </button>
                </span>
              </>
            ) : (
              <>
                アドレスバーの右の「インストール」のアイコンを押します。見つからないときは、Chrome
                のメニュー（︙）→「キャスト、保存、共有」→「ページをアプリとしてインストール」。
              </>
            )}
          </li>
          <li>
            別の窓でアプリが開きます。ネットが無くても使えます（Java
            の実行環境を1回ダウンロードしたあと）。
          </li>
        </ol>
        <p role="status" className="mt-2 text-sm text-ink-dim">
          {note}
        </p>
      </section>

      <section aria-labelledby="setup-dock" className={panel}>
        <h2 id="setup-dock" className="font-display text-display-s">
          2. Dock に置く
        </h2>
        <ol className="mt-3 grid list-decimal gap-2 pl-5 text-sm">
          <li>インストールしたアプリを開きます。</li>
          <li>Dock に出たアイコンを、右クリック（2本指でクリック）します。</li>
          <li>「オプション」→「Dock に追加」を選びます。</li>
          <li>次からは、Dock のアイコンを押すだけで開けます。</li>
        </ol>
        <p className="mt-3 text-xs text-ink-dim">
          アプリとブラウザのタブを両方開いて操作すると、学習時間を二重に数えます。どちらか一方で使ってください。
        </p>
      </section>

      {/* ログイン時に自動で開く（後続 F-SETUP-2）。Chrome と Apple の公式のヘルプに書かれている手順だけを書く */}
      <section aria-labelledby="setup-login" className={panel}>
        <h2 id="setup-login" className="font-display text-display-s">
          （任意）Mac にログインしたときに開く
        </h2>
        <p className="mt-2 text-sm text-ink-dim">
          インストールしたあとで、どちらか一方を設定します。開いても、何もせずに閉じてかまいません。
        </p>
        <h3 className="mt-4 text-sm font-bold">Chrome で設定する</h3>
        <ol className="mt-2 grid list-decimal gap-2 pl-5 text-sm">
          <li>
            Chrome のアドレスバーに <Code>chrome://apps</Code> と入れて開きます。
          </li>
          <li>このアプリのアイコンを右クリックします。</li>
          <li>
            「Launch at
            startup」を選びます（日本語の表示では名前が違うことがあります）。やめるときは、同じ操作でチェックを外します。
          </li>
        </ol>
        <h3 className="mt-4 text-sm font-bold">macOS で設定する</h3>
        <ol className="mt-2 grid list-decimal gap-2 pl-5 text-sm">
          <li>アップルメニュー →「システム設定」を開き、サイドバーの「一般」を押します。</li>
          <li>
            「ログイン項目と機能拡張」を押します（macOS の版によって名前が違うことがあります）。
          </li>
          <li>
            項目のリストの下の追加ボタンを押し、インストールしたこのアプリを選んで「追加」を押します。やめるときは、リストで選んで削除ボタンを押します。
          </li>
        </ol>
        <p className="mt-3 text-xs text-ink-dim">
          どちらも Chrome と Apple
          のヘルプに書かれている手順です。このアプリで動きを確かめたものではありません。
        </p>
      </section>

      <section aria-labelledby="setup-local" className={panel}>
        <h2 id="setup-local" className="font-display text-display-s">
          3. 手元の準備（JDK 25・VS Code・作業フォルダ）
        </h2>
        <ol className="mt-3 grid list-decimal gap-3 pl-5 text-sm">
          <li>
            ターミナルで <Code>java -version</Code> と打ちます。<Code>25</Code> で始まる版が出れば
            OK。出なければ Temurin 25（adoptium.net）を入れます。
          </li>
          <li>
            VS Code（無ければ code.visualstudio.com から入れます）で{' '}
            <kbd className="kbd">Cmd+Shift+P</kbd> を押し、「Shell Command: Install &apos;code&apos;
            command in PATH」を選びます。ターミナルで <Code>code</Code> が使えるようになります。Java
            の拡張が無くても、判定は動きます。
          </li>
          <li>
            作業フォルダの zip を落とします。
            <span className="mt-2 block">
              <a
                href={zipUrl('java-quest.zip')}
                download
                className={buttonClass('secondary', 'sm')}
              >
                全章の zip
              </a>
            </span>
          </li>
          <li>
            展開してできた <Code>java-quest</Code> フォルダを、ホーム（<Code>~/java-quest</Code>
            ）に移します。
          </li>
          <li>
            VS Code で章のフォルダを開きます: <Code>code ~/java-quest/ch00</Code>
            。「作成者を信頼しますか」と聞かれたら、信頼する（Yes, I trust the
            authors）を選びます。信頼しないと判定が動きません。
          </li>
          <li>
            <Code>Hello.java</Code> を開いて <kbd className="kbd">Cmd+Shift+B</kbd>{' '}
            を押します。ターミナルに <Code>JQ-CHECK</Code>{' '}
            で始まる結果が出れば、準備はできています。
          </li>
        </ol>
        {p00 && (
          <Link to={`/project/${p00.id}`} className={buttonClass('secondary', 'md', 'mt-4')}>
            手元の準備（{p00.id}）を開く
          </Link>
        )}
      </section>
    </div>
  );
}
