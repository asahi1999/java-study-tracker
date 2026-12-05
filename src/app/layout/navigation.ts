// ヘッダーと下のバーのナビ（05-visual-design.md 5-3・7-10）。項目は 地図 作品 図鑑 記録 設定
export type NavItem = { to: string; label: string; icon: NavIconName };
export type NavIconName = 'map' | 'works' | 'dex' | 'journal' | 'settings';

export const NAV_ITEMS: readonly NavItem[] = [
  { to: '/map', label: '地図', icon: 'map' },
  { to: '/works', label: '作品', icon: 'works' },
  { to: '/dex', label: '図鑑', icon: 'dex' },
  { to: '/journal', label: '記録', icon: 'journal' },
  { to: '/settings', label: '設定', icon: 'settings' },
];
