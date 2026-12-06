// 「v1 のデータを JSON で書き出す」（F-DATA-4）。設定と、移行に失敗したときのホームの帯で使う
import { useCallback, useEffect, useState } from 'react';

import { useServices } from '@/app/services';
import { v1Exists } from '@/db/v1/v1Database';
import { exportV1 } from '@/db/v1/v1Export';
import { downloadText } from '@/lib/download';

export type V1ExportState = {
  /** v1 の DB があるか（確かめている間は null） */
  available: boolean | null;
  busy: boolean;
  /** 結果の1文（保存を始めた・無かった・開けなかった） */
  message: string | null;
  error: boolean;
  run: () => Promise<void>;
  /** v1 の DB があるかを確かめ直す（削除したあと） */
  recheck: () => Promise<void>;
};

export const V1_NOT_FOUND_TEXT = 'このブラウザに v1 のデータはありません';

export function useV1Export(): V1ExportState {
  const { now } = useServices();
  const [available, setAvailable] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    v1Exists().then(
      (v) => !cancelled && setAvailable(v),
      () => !cancelled && setAvailable(false),
    );
    return () => {
      cancelled = true;
    };
  }, []);

  const run = useCallback(async () => {
    setBusy(true);
    const r = await exportV1(now());
    setBusy(false);
    if (r.kind === 'ok') {
      downloadText(r.text, r.fileName);
      setError(false);
      setMessage(`${r.fileName} の保存を始めました`);
    } else if (r.kind === 'not-found') {
      setAvailable(false);
      setError(true);
      setMessage(V1_NOT_FOUND_TEXT);
    } else {
      setError(true);
      setMessage(r.message);
    }
  }, [now]);

  const recheck = useCallback(async () => {
    setAvailable(await v1Exists().catch(() => false));
    setMessage(null);
  }, []);

  return { available, busy, message, error, run, recheck };
}
