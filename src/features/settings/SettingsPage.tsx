// 設定（#/settings。設計書 1-3、F-SET-1・2・5、F-DATA-1・2・4）。カードと表だけ（05-visual-design.md 7-11）
import { useLiveQuery } from 'dexie-react-hooks';
import { type ReactNode, useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

import { clearTeavmCache, isOfflineReady } from '@/app/pwa';
import { useServices } from '@/app/services';
import { useRunnerStatus } from '@/app/useRunnerStatus';
import { buttonClass } from '@/components/game/buttonStyles';
import { Modal } from '@/components/ui/Modal';
import { checkV1Deletable, migrateFromV1, type V1DeleteCheck } from '@/db/v1/migrate';
import { deleteV1Database } from '@/db/v1/v1Database';
import { applyImport, exportV2, type PreparedImport, prepareImport } from '@/db/v2/backup';
import { v2db } from '@/db/v2/database';
import { saveJavaSupport } from '@/db/v2/meta';
import { updateSettings } from '@/db/v2/settings';
import type { MetaJava, MetaMigration, MetaSettings } from '@/db/v2/types';
import { ownedGifts } from '@/domain/progress/welcome';
import { TILE_LABELS, type TileName } from '@/domain/tiles/tileTable';
import { JavaStatusChip } from '@/features/home/JavaStatusChip';
import { useSettings } from '@/hooks/useSettings';
import { downloadText } from '@/lib/download';
import { formatDateTime, formatMinutes } from '@/lib/format';
import { TEAVM_VERSION } from '@/runtime/java/assets';
import { isWasmGcSupported } from '@/runtime/java/support';
import { useToastStore } from '@/stores/toastStore';

import { useV1Export, V1_NOT_FOUND_TEXT } from './useV1Export';

/** 押せないボタンは、塗りを消して枠だけにする（押せるボタンと形で見分けられるように） */
const DISABLED_LOOK = 'disabled:bg-transparent disabled:shadow-[inset_0_0_0_2px_rgb(var(--line))]';

function Section({
  id,
  title,
  lead,
  children,
}: {
  id: string;
  title: string;
  lead?: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="notch-2 border-2 border-line bg-panel p-6">
      <h2 id={id} className="font-display text-display-s">
        {title}
      </h2>
      {lead && <p className="mt-1 text-sm text-ink-dim">{lead}</p>}
      <div className="mt-4 grid gap-4">{children}</div>
    </section>
  );
}

const OPTION =
  'flex cursor-pointer items-center gap-2 bg-panel-2 px-3 py-2 text-sm shadow-[inset_0_0_0_1px_rgb(var(--line-strong))] has-[:checked]:font-bold has-[:checked]:shadow-[inset_0_0_0_2px_rgb(var(--torch))] has-[:focus-visible]:shadow-focus-in';

function Choices<T extends string | number>({
  legend,
  value,
  options,
  onChange,
}: {
  legend: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  const name = useId();
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-bold">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <label key={o.value} className={OPTION}>
            <input
              type="radio"
              name={name}
              checked={value === o.value}
              onChange={() => onChange(o.value)}
              className="accent-[rgb(var(--torch))]"
            />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

const THEMES: readonly { value: MetaSettings['theme']; label: string }[] = [
  { value: 'light', label: 'ライト' },
  { value: 'dark', label: 'ダーク' },
  { value: 'system', label: 'システムに合わせる' },
];
const TILE_SIZES: readonly { value: MetaSettings['tileSize']; label: string }[] = [
  { value: 16, label: '16px' },
  { value: 24, label: '24px' },
  { value: 32, label: '32px' },
];

function LookSection() {
  const settings = useSettings();
  return (
    <Section id="settings-look" title="見た目">
      <Choices
        legend="テーマ"
        value={settings.theme}
        options={THEMES}
        onChange={(theme) => void updateSettings({ theme })}
      />
      <Choices
        legend="出力のタイルの大きさ"
        value={settings.tileSize}
        options={TILE_SIZES}
        onChange={(tileSize) => void updateSettings({ tileSize })}
      />
      <SkinChoices />
    </Section>
  );
}

/** おみやげの見た目（F-WORK-2、F-SET-5）。もらったものだけ。タイルごとに「ふつう」かおみやげを選ぶ */
function SkinChoices() {
  const { content } = useServices();
  const settings = useSettings();
  const chests = useLiveQuery(() => v2db.chests.toArray(), []);
  const owned = ownedGifts(content.course.gifts, chests ?? []);
  if (owned.length === 0) return null;
  const tiles = [...new Set(owned.map((g) => g.tile))];
  return (
    <>
      {tiles.map((tile) => (
        <Choices
          key={tile}
          legend={`おみやげの見た目: ${TILE_LABELS[tile as TileName] ?? tile}`}
          value={settings.skins[tile] ?? ''}
          options={[
            { value: '', label: 'ふつう' },
            ...owned.filter((g) => g.tile === tile).map((g) => ({ value: g.id, label: g.name })),
          ]}
          onChange={(id) => {
            const skins = { ...settings.skins };
            if (id) skins[tile] = id;
            else delete skins[tile];
            void updateSettings({ skins });
          }}
        />
      ))}
    </>
  );
}

function JavaSection() {
  const { runner, now } = useServices();
  const state = useRunnerStatus(runner);
  const java = useLiveQuery(() => v2db.meta.get('java')) as MetaJava | undefined;
  const [checked, setChecked] = useState<string | null>(null);

  const recheck = async () => {
    const ok = isWasmGcSupported();
    await saveJavaSupport(
      ok ? 'ok' : 'unsupported',
      now().toISOString(),
      ok ? null : 'WebAssembly GC（WasmGC）が使えない',
    );
    setChecked(
      !ok
        ? 'このブラウザでは Java を動かせません（WasmGC が使えない）。'
        : runner.status === 'unsupported'
          ? 'WasmGC は使えます。Hello を動かす確かめは、ページを再読み込みしたあとの準備でもう一度行います。'
          : 'このブラウザで Java を動かせます。',
    );
  };

  return (
    <Section
      id="settings-java"
      title="Java 実行環境"
      lead={`teavm-javac ${TEAVM_VERSION}（ブラウザの中で Java をコンパイルして動かす）`}
    >
      <JavaStatusChip status={state.status} progress={state.progress} />
      {java?.detail && <p className="text-xs text-ink-dim">判定: {java.detail}</p>}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => void runner.prepare()}
          disabled={
            state.status === 'ready' ||
            state.status === 'downloading' ||
            state.status === 'unsupported'
          }
          className={buttonClass('secondary', 'md', DISABLED_LOOK)}
        >
          {state.status === 'failed' ? 'もう一度ダウンロード' : '今すぐ準備する'}
        </button>
        {/* 押せない理由は、押せないボタンのすぐ隣に出す */}
        {state.status === 'ready' && (
          <span className="self-center text-xs text-ink-dim">準備できています</span>
        )}
        <button type="button" onClick={() => void recheck()} className={buttonClass('ghost', 'md')}>
          使えるかもう一度確かめる
        </button>
      </div>
      <p role="status" className="text-xs text-ink-dim">
        {checked ?? ''}
      </p>
      <OfflineStatus ready={state.status === 'ready'} />
      <p className="text-sm text-ink-dim">
        対応しているのはパソコンの Chrome です（確かめた版: Chrome 158）。ほかのブラウザでは「Chrome
        で開く」の案内が出ます。
      </p>
    </Section>
  );
}

function ImportSummary({ prepared }: { prepared: PreparedImport }) {
  if (prepared.kind === 'v1') {
    const s = prepared.summary;
    return (
      <div className="grid gap-2 text-sm">
        <p>v1 のデータです。「旧記録」だけを置き換えます。今の進み具合は消えません。</p>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
          <dt className="text-ink-dim">学習ログ</dt>
          <dd>
            {s.logCount}件（合計 {formatMinutes(s.totalMinutes)}）
          </dd>
          <dt className="text-ink-dim">週のメモ</dt>
          <dd>{s.memoCount}件</dd>
          <dt className="text-ink-dim">旧バッジ</dt>
          <dd>{s.badgeCount}個</dd>
        </dl>
        {!prepared.read.valid && (
          <p className="text-xs text-ink-dim">
            v1
            の検査を通らない部分があります。読めたところだけ旧記録に出します（ファイルの中身はそのまま残します）。
          </p>
        )}
      </div>
    );
  }
  const s = prepared.summary;
  return (
    <div className="grid gap-2 text-sm">
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
        <dt className="text-ink-dim">エクスポートした日時</dt>
        <dd>{formatDateTime(s.exportedAt)}</dd>
        <dt className="text-ink-dim">クリアしたステップ</dt>
        <dd>{s.cleared}件</dd>
        <dt className="text-ink-dim">実行・答えの記録</dt>
        <dd>{s.attempts}件</dd>
        <dt className="text-ink-dim">書きかけ</dt>
        <dd>{s.drafts}件</dd>
        <dt className="text-ink-dim">エラー図鑑</dt>
        <dd>{s.dex}件</dd>
      </dl>
      <p>
        今のデータはすべて消え、このファイルの内容に置き換わります。
        {s.hasLegacy
          ? '旧記録もファイルのものになります。'
          : 'ファイルに旧記録が無いので、今の旧記録はそのまま残します。'}
        元に戻せないので、今のデータを残したいときは、先にエクスポートしてください。
      </p>
    </div>
  );
}

function DataSection() {
  const { now, content } = useServices();
  const show = useToastStore((s) => s.show);
  const inputRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<string[]>([]);
  const [pending, setPending] = useState<{ prepared: PreparedImport; fileName: string } | null>(
    null,
  );
  const [importing, setImporting] = useState(false);

  const doExport = async () => {
    try {
      const { fileName, text } = await exportV2(now(), content.course.version);
      downloadText(text, fileName);
      setMessage(`${fileName} の保存を始めました`);
    } catch (e) {
      setMessage(`エクスポートできませんでした: ${String((e as Error)?.message ?? e)}`);
    }
  };

  const onFile = async (file: File | undefined) => {
    if (inputRef.current) inputRef.current.value = '';
    if (!file) return;
    const r = await prepareImport(file);
    if (!r.ok) {
      setErrors(r.errors);
      return;
    }
    setErrors([]);
    setPending({ prepared: r.value, fileName: file.name });
  };

  const doImport = async () => {
    if (!pending) return;
    setImporting(true);
    try {
      await applyImport(pending.prepared, now().toISOString());
      show({ title: 'データを読み込みました' });
      setPending(null);
    } catch {
      setErrors(['書き込みの途中で失敗しました。データは変えていません。もう一度試してください。']);
      setPending(null);
    } finally {
      setImporting(false);
    }
  };

  return (
    <Section
      id="settings-data"
      title="データ"
      lead="記録はこのブラウザの中だけにあります。ほかのブラウザや本番の URL へ移すときは、エクスポートしてからインポートします。"
    >
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => void doExport()}
          className={buttonClass('secondary', 'md')}
        >
          エクスポート（JSON を保存）
        </button>
        <label
          className={buttonClass(
            'ghost',
            'md',
            'cursor-pointer has-[:focus-visible]:shadow-focus-in',
          )}
        >
          インポート（JSON を選ぶ）
          <input
            ref={inputRef}
            type="file"
            accept=".json,application/json"
            onChange={(e) => void onFile(e.target.files?.[0])}
            className="sr-only"
          />
        </label>
      </div>
      <p role="status" className="text-xs text-ink-dim">
        {message}
      </p>
      <p className="text-xs text-ink-dim">
        インポートは v2 のファイル（全部を置き換える）と、v1
        のファイル（旧記録だけを置き換える）の両方を読めます。
      </p>
      {errors.length > 0 && (
        <div
          role="alert"
          className="bg-panel-2 p-3 text-sm shadow-[inset_2px_0_0_rgb(var(--ember))]"
        >
          <p className="font-bold">読み込めませんでした。データは変えていません。</p>
          <ul className="mt-1 list-disc pl-5 text-xs">
            {errors.slice(0, 10).map((e, i) => (
              <li key={i} className="break-all">
                {e}
              </li>
            ))}
          </ul>
          {errors.length > 10 && <p className="mt-1 text-xs">ほかに {errors.length - 10} 件</p>}
        </div>
      )}
      <Modal
        open={pending !== null}
        onClose={() => setPending(null)}
        title="この内容で読み込みますか？"
        footer={
          <>
            <button
              type="button"
              onClick={() => setPending(null)}
              className={buttonClass('secondary', 'md')}
            >
              やめる
            </button>
            <button
              type="button"
              disabled={importing}
              onClick={() => void doImport()}
              className={buttonClass('primary', 'md')}
            >
              {pending?.prepared.kind === 'v1' ? '旧記録を置き換える' : 'すべて置き換える'}
            </button>
          </>
        }
      >
        {pending && (
          <div className="grid gap-3">
            <p className="break-all text-sm font-bold">{pending.fileName}</p>
            <ImportSummary prepared={pending.prepared} />
          </div>
        )}
      </Modal>
    </Section>
  );
}

function migrationText(m: MetaMigration | undefined): string {
  if (!m) return 'まだ確かめていません';
  switch (m.status) {
    case 'done':
      return `済（${formatDateTime(m.at)}）${m.hasLegacy ? '' : '。v1 の記録はありませんでした'}`;
    case 'not-found':
      return `このブラウザに v1 のデータはありません（${formatDateTime(m.at)}に確かめました）`;
    case 'failed':
      return `読み込めませんでした（${m.error ?? '理由不明'}）。次に開いたときに読み直します`;
  }
}

function MigrationSection() {
  const { now } = useServices();
  const migration = useLiveQuery(() => v2db.meta.get('migration')) as MetaMigration | undefined;
  const v1 = useV1Export();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState('');
  const confirmRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (confirm) confirmRef.current?.focus();
  }, [confirm]);

  const reread = async () => {
    setBusy(true);
    const r = await migrateFromV1(now().toISOString(), { force: true });
    setBusy(false);
    setConfirm(false);
    setResult(
      r.kind === 'migrated'
        ? r.hasLegacy
          ? `読み直しました（学習ログの合計 ${formatMinutes(r.totalMinutes)}）`
          : '読み直しました。v1 の記録はありませんでした'
        : r.kind === 'failed'
          ? `読み込めませんでした: ${r.error}`
          : V1_NOT_FOUND_TEXT,
    );
  };

  const noV1 = v1.available === false;
  return (
    <Section
      id="settings-migration"
      title="v1 からの移行"
      lead="前のアプリ（v1）の記録は「記録」の「旧記録」で読めます。v1 のデータは、下の「v1 のデータを削除する」を押さない限り、消しも書きかえもしません。"
    >
      <p className="text-sm">
        <span className="text-ink-dim">状態: </span>
        {migrationText(migration)}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        {confirm ? (
          <span className="flex flex-wrap items-center gap-2 text-sm">
            旧記録を、v1 のデータで置き換えますか？
            <button
              ref={confirmRef}
              type="button"
              disabled={busy}
              onClick={() => void reread()}
              className={buttonClass('secondary', 'sm')}
            >
              読み直す
            </button>
            <button
              type="button"
              onClick={() => setConfirm(false)}
              className={buttonClass('link', 'sm')}
            >
              やめる
            </button>
          </span>
        ) : (
          <button
            type="button"
            disabled={noV1}
            onClick={() => setConfirm(true)}
            className={buttonClass('secondary', 'md', DISABLED_LOOK)}
          >
            v1 のデータから読み直す
          </button>
        )}
        <button
          type="button"
          disabled={noV1 || v1.busy}
          onClick={() => void v1.run()}
          className={buttonClass('ghost', 'md')}
        >
          v1 のデータを JSON で書き出す
        </button>
        {noV1 && <span className="text-xs text-ink-dim">{V1_NOT_FOUND_TEXT}</span>}
      </div>
      <p role="status" className={`text-xs ${v1.error ? 'text-ember' : 'text-ink-dim'}`}>
        {result || (v1.message && v1.message !== V1_NOT_FOUND_TEXT ? v1.message : '')}
      </p>
      {v1.available && (
        <DeleteV1
          onDeleted={async () => {
            await v1.recheck();
            setResult('v1 のデータを削除しました。旧記録はそのまま残っています');
          }}
        />
      )}
    </Section>
  );
}

/** 押せないときの理由（null は押せる） */
function deleteBlockedText(check: V1DeleteCheck | null): string | null {
  const reread = '先に上の［v1 のデータから読み直す］を押すと、削除できるようになります';
  if (!check) return '旧記録と v1 のデータを照らしています…';
  switch (check.kind) {
    case 'ok':
      return null;
    case 'not-found':
      return V1_NOT_FOUND_TEXT;
    case 'no-legacy':
      return '旧記録への移行が済んでから削除できます（今の状態は上のとおり）';
    case 'from-file':
      return `今の旧記録はファイルから読み込んだもので、このブラウザの v1 のデータが入っているか確かめられません。${reread}`;
    case 'differs':
      return `今の旧記録と、このブラウザの v1 のデータの中身が違います（別のブラウザの記録か、移行のあとに v1 で足した記録があります）。${reread}`;
    case 'failed':
      return `v1 のデータを読めないので、削除できません（${check.error}）`;
  }
}

/**
 * 旧データ（v1 の DB）を削除する（後続 F-DATA-3。確認あり）。
 * このブラウザの v1 の中身が v2 の旧記録に入っていると確かめられたとき（checkV1Deletable）だけ押せる。
 * ［削除する］を押したときにも、もう一度確かめてから消す。消すと v1 のデータからの読み直しと JSON の書き出しはできなくなる
 */
function DeleteV1({ onDeleted }: { onDeleted: () => Promise<void> }) {
  const legacy = useLiveQuery(() => v2db.legacy.get('v1'));
  const legacyKey = legacy ? `${legacy.source}@${legacy.importedAt}` : 'none';
  // 照らした結果と確認の文は、旧記録が変わったら（読み直し・インポート）使わない
  const [checked, setChecked] = useState<{ key: string; result: V1DeleteCheck } | null>(null);
  const check = checked?.key === legacyKey ? checked.result : null;
  const [confirmFor, setConfirmFor] = useState<string | null>(null);
  const confirm = confirmFor === legacyKey;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const confirmRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    let cancelled = false;
    void checkV1Deletable().then((result) => {
      if (!cancelled) setChecked({ key: legacyKey, result });
    });
    return () => {
      cancelled = true;
    };
  }, [legacyKey]);
  useEffect(() => {
    if (confirm) confirmRef.current?.focus();
  }, [confirm]);
  const remove = async () => {
    setBusy(true);
    setError('');
    try {
      // 確認の文を出してから、ほかのタブで v1・旧記録が変わっていないか
      const again = await checkV1Deletable();
      if (again.kind !== 'ok') {
        setChecked({ key: legacyKey, result: again });
        setConfirmFor(null);
        setError('削除しませんでした。v1 のデータか旧記録が変わっています');
        return;
      }
      await deleteV1Database();
      setConfirmFor(null);
      await onDeleted();
    } catch (e) {
      setError(`削除できませんでした: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setBusy(false);
    }
  };
  const blocked = deleteBlockedText(check);
  const summary = check?.kind === 'ok' ? check.summary : null;
  return (
    <div className="grid gap-2 border-t-2 border-dashed border-line pt-3">
      {confirm && summary ? (
        <div className="grid gap-2 text-sm">
          <p>このブラウザの v1 のデータを、すべて削除しますか？ 消えるのは次のものです。</p>
          <ul className="list-disc pl-5">
            <li>
              学習ログ {summary.logCount}件（合計 {formatMinutes(summary.totalMinutes)}）
            </li>
            <li>
              週のメモ {summary.memoCount}件・バッジ {summary.badgeCount}個
            </li>
            <li>週の状態・スキルのチェック・リポジトリの URL・v1 の設定</li>
          </ul>
          <p>
            同じ中身が v2
            の旧記録に入っていることを確かめたので、「記録」の「旧記録」ではこのまま読めます。削除すると元に戻せず、v1
            のデータから読み直すことと、v1 のデータを JSON で書き出すことはできなくなります。先に
            JSON で書き出して保管しておくと安心です。
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              ref={confirmRef}
              type="button"
              disabled={busy}
              onClick={() => void remove()}
              className={buttonClass('secondary', 'sm')}
            >
              削除する
            </button>
            <button
              type="button"
              onClick={() => setConfirmFor(null)}
              className={buttonClass('link', 'sm')}
            >
              やめる
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={blocked !== null}
            onClick={() => {
              setError('');
              setConfirmFor(legacyKey);
            }}
            className={buttonClass('ghost', 'md', DISABLED_LOOK)}
          >
            v1 のデータを削除する
          </button>
          {blocked && <span className="text-xs text-ink-dim">{blocked}</span>}
        </div>
      )}
      {error && (
        <p role="alert" className="text-xs text-ember">
          {error}
        </p>
      )}
    </div>
  );
}

/** オフライン用に保存済みか（設計書 11-2、N-OFF-2）。保存し直すときはキャッシュを消して再読み込み */
function OfflineStatus({ ready }: { ready: boolean }) {
  const [saved, setSaved] = useState<boolean | null | undefined>(undefined);
  useEffect(() => {
    let cancelled = false;
    let timer: number | undefined;
    // 取得が終わってからキャッシュに書き終わるまで少しかかるので、保存前のあいだは確かめ直す
    const check = () =>
      void isOfflineReady().then((v) => {
        if (cancelled) return;
        setSaved(v);
        if (v === false) timer = window.setTimeout(check, 3000);
      });
    check();
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [ready]);
  if (saved === undefined || saved === null) return null;
  const redo = async () => {
    await clearTeavmCache();
    window.location.reload();
  };
  return (
    <div className="flex flex-wrap items-center gap-3 text-sm">
      <span>
        {saved
          ? 'オフライン用に保存済みです（ネットが無くても Java を動かせます）。'
          : 'まだオフライン用に保存していません（準備が終わると保存されます）。'}
      </span>
      {saved && (
        <button type="button" onClick={() => void redo()} className={buttonClass('ghost', 'sm')}>
          保存し直す
        </button>
      )}
    </div>
  );
}

function GuideSection() {
  return (
    <Section
      id="settings-guide"
      title="準備とライセンス"
      lead="インストール・Dock・手元の準備の手順と、同梱しているソフトウェア"
    >
      <div className="flex flex-wrap gap-2">
        <Link to="/setup" className={buttonClass('secondary', 'md')}>
          準備の手順
        </Link>
        <Link to="/licenses" className={buttonClass('ghost', 'md')}>
          ライセンス
        </Link>
      </div>
      <p className="text-xs text-ink-dim">
        アプリの更新があるときは、画面の上に「更新があります［更新する］」が出ます。書きかけは保存してから切り替えます。
      </p>
    </Section>
  );
}

export function SettingsPage() {
  useEffect(() => {
    document.title = '設定 - Java ダンジョン工房';
  }, []);
  return (
    <div className="grid max-w-[760px] gap-6">
      <h1 className="font-display text-display-m">設定</h1>
      <LookSection />
      <JavaSection />
      <DataSection />
      <MigrationSection />
      <GuideSection />
      <p className="text-xs text-ink-faint">版 {__APP_VERSION__}</p>
    </div>
  );
}
