// 設定（meta.settings）を読む。行が無いときは既定の値
import { useLiveQuery } from 'dexie-react-hooks';

import { v2db } from '@/db/v2/database';
import { DEFAULT_SETTINGS } from '@/db/v2/settings';
import type { MetaSettings } from '@/db/v2/types';

export function useSettings(): MetaSettings {
  const row = useLiveQuery(() => v2db.meta.get('settings')) as MetaSettings | undefined;
  return { ...DEFAULT_SETTINGS, ...row };
}

/** 出力のタイルの大きさ（F-SET-5） */
export function useTileSize(): MetaSettings['tileSize'] {
  return useSettings().tileSize;
}
