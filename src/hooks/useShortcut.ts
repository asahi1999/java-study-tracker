// 近道ルート（後続 F-FC-2）: おかわりを後回しにしているか。meta.shortcut から読む
import { useLiveQuery } from 'dexie-react-hooks';

import { getMeta } from '@/db/v2/meta';

export function useShortcut(): boolean {
  return useLiveQuery(async () => (await getMeta('shortcut'))?.enabled ?? false, []) ?? false;
}
