// ライセンス（#/licenses。F-SET-3、02-requirements.md N-QUAL-4）。
// 同梱する teavm-javac（TeaVM・OpenJDK の javac を含む）の告知は、配布物と同じフォルダの
// THIRD_PARTY_NOTICES.md・SOURCE.md を読んで出す（1か所だけに持つ）
import { useEffect, useState } from 'react';

import { Markdown } from '@/components/game/Markdown';
import { TEAVM_DIR, TEAVM_VERSION } from '@/runtime/java/assets';

const panel = 'notch-2 border-2 border-line bg-panel p-6';

type Doc = { status: 'loading' } | { status: 'ok'; text: string } | { status: 'error' };

function useText(path: string): Doc {
  const [doc, setDoc] = useState<Doc>({ status: 'loading' });
  useEffect(() => {
    let cancelled = false;
    fetch(`${import.meta.env.BASE_URL}${path}`)
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error(String(r.status)))))
      .then(
        (text) => !cancelled && setDoc({ status: 'ok', text }),
        () => !cancelled && setDoc({ status: 'error' }),
      );
    return () => {
      cancelled = true;
    };
  }, [path]);
  return doc;
}

function Notice({ title, path }: { title: string; path: string }) {
  const doc = useText(path);
  const href = `${import.meta.env.BASE_URL}${path}`;
  return (
    <section aria-label={title} className={panel}>
      {doc.status === 'loading' && <p className="text-sm text-ink-dim">読み込み中…</p>}
      {doc.status === 'error' && (
        <p className="text-sm">
          読み込めませんでした（オフラインかもしれません）。
          <a href={href} className="underline">
            {title}
          </a>
        </p>
      )}
      {doc.status === 'ok' && <Markdown text={doc.text} className="!text-sm" />}
    </section>
  );
}

const ROWS: { name: string; license: string; source: string }[] = [
  {
    name: `teavm-javac ${TEAVM_VERSION}`,
    license: 'Apache License 2.0',
    source: 'https://github.com/konsoletyper/teavm-javac',
  },
  {
    name: 'TeaVM 0.17.0',
    license: 'Apache License 2.0',
    source: 'https://github.com/konsoletyper/teavm',
  },
  {
    name: 'OpenJDK の javac（jdk25u）',
    license: 'GNU General Public License v2 with the Classpath Exception',
    source: 'https://github.com/openjdk/jdk25u',
  },
  {
    name: 'フォント DotGothic16・BIZ UDPGothic・IBM Plex Mono',
    license: 'SIL Open Font License 1.1',
    source: 'https://fontsource.org/',
  },
];

export function LicensesPage() {
  useEffect(() => {
    document.title = 'ライセンス - Java ダンジョン工房';
  }, []);
  return (
    <div className="grid max-w-[860px] gap-6">
      <header>
        <h1 className="font-display text-display-m">ライセンス</h1>
        <p className="mt-1 text-sm text-ink-dim">
          ブラウザの中で Java
          を動かすために、次のソフトウェアを同梱しています。中身は直していません。
        </p>
      </header>
      <section aria-labelledby="licenses-list" className={panel}>
        <h2 id="licenses-list" className="font-display text-display-s">
          同梱しているもの
        </h2>
        <table className="mt-3 w-full text-left text-sm">
          <thead className="text-xs text-ink-dim">
            <tr>
              <th className="py-1 pr-3 font-normal">ソフトウェア</th>
              <th className="py-1 pr-3 font-normal">ライセンス</th>
              <th className="py-1 font-normal">ソース</th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map((r) => (
              <tr key={r.name} className="border-t border-line align-top">
                <td className="py-2 pr-3">{r.name}</td>
                <td className="py-2 pr-3">{r.license}</td>
                <td className="break-all py-2">
                  <a href={r.source} target="_blank" rel="noreferrer" className="underline">
                    {r.source}
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <Notice title="THIRD_PARTY_NOTICES.md" path={`${TEAVM_DIR}THIRD_PARTY_NOTICES.md`} />
      <Notice title="SOURCE.md" path={`${TEAVM_DIR}SOURCE.md`} />
    </div>
  );
}
