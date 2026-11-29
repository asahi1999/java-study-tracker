// ヘッダーと下のバーのナビ（05-visual-design.md 7-10）。設計の項目は 地図 作品 図鑑 記録 設定。
// 作品・図鑑はフェーズ4b で画面ができてから足す
export type NavItem = { to: string; label: string; icon: NavIconName };
export type NavIconName = 'map' | 'journal' | 'settings';

export const NAV_ITEMS: readonly NavItem[] = [
  { to: '/map', label: '地図', icon: 'map' },
  { to: '/journal', label: '記録', icon: 'journal' },
  { to: '/settings', label: '設定', icon: 'settings' },
];
