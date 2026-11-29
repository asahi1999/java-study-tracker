// 設定（meta.settings。設計書 3-2・F-SET）。行が無いときは既定の値
import { v2db } from './database';
import type { MetaSettings } from './types';

export const DEFAULT_SETTINGS: MetaSettings = {
  key: 'settings',
  theme: 'system',
  tileSize: 24,
  skins: {},
};

export async function getSettings(): Promise<MetaSettings> {
  const row = (await v2db.meta.get('settings')) as MetaSettings | undefined;
  return { ...DEFAULT_SETTINGS, ...row };
}

export async function updateSettings(
  patch: Partial<Omit<MetaSettings, 'key'>>,
): Promise<MetaSettings> {
  return v2db.transaction('rw', v2db.meta, async () => {
    const next: MetaSettings = { ...(await getSettings()), ...patch, key: 'settings' };
    await v2db.meta.put(next);
    return next;
  });
}
