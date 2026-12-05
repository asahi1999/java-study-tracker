// ホームなどの枠（05-visual-design.md 7-10）。上の帯 56px。スマホ幅（768px 未満）はナビを下のバーに出す
import { useLiveQuery } from 'dexie-react-hooks';
import { Link, NavLink, Outlet } from 'react-router-dom';

import { LevelMeter } from '@/components/game/LevelMeter';
import { PixelTorchLogo } from '@/components/game/PixelTorchLogo';
import { v2db } from '@/db/v2/database';

import { NavIcon } from './NavIcon';
import { NAV_ITEMS } from './navigation';

/** 図鑑の横の数（技カードの枚数＋発見したエラーの数。05-visual-design.md 7-10） */
function useDexCount(): number | null {
  return (
    useLiveQuery(async () => (await v2db.cards.count()) + (await v2db.dex.count()), []) ?? null
  );
}

export function AppLayout() {
  const dexCount = useDexCount();
  return (
    <div className="min-h-screen bg-bg pb-14 md:pb-0">
      <header className="sticky top-0 z-10 border-b-2 border-line bg-topbar">
        <div className="mx-auto flex h-14 max-w-[1320px] items-center gap-3 px-4 md:px-8">
          <Link to="/" className="flex items-center gap-3 focus-visible:shadow-focus-in">
            <PixelTorchLogo size={32} />
            <span className="font-display text-display-s text-ink">Java ダンジョン工房</span>
          </Link>
          <nav aria-label="メイン" className="ml-auto hidden md:block">
            <ul className="flex items-center gap-1">
              {NAV_ITEMS.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    className={({ isActive }) =>
                      `block px-2.5 py-1.5 text-sm hover:bg-panel-2 hover:text-ink focus-visible:shadow-focus-in focus-visible:outline-none ${
                        isActive
                          ? 'font-bold text-ink shadow-[inset_0_-2px_0_rgb(var(--torch))]'
                          : 'text-ink-dim'
                      }`
                    }
                  >
                    {item.label}
                    {item.to === '/dex' && dexCount !== null && dexCount > 0 && (
                      <span
                        aria-hidden="true"
                        className="ml-1 font-mono text-xs font-normal text-ink-faint"
                      >
                        {dexCount}
                      </span>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
          <div className="ml-auto md:ml-2">
            <LevelMeter />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-[1320px] px-4 py-8 md:px-8">
        <Outlet />
      </main>
      {/* スマホ幅の下のバー（いまの画面は上に 2px の torch） */}
      <nav
        aria-label="メイン（下）"
        className="fixed inset-x-0 bottom-0 z-10 border-t-2 border-line bg-topbar pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <ul
          className="grid h-14"
          style={{ gridTemplateColumns: `repeat(${NAV_ITEMS.length + 1}, 1fr)` }}
        >
          {[{ to: '/', label: 'ホーム', icon: null }, ...NAV_ITEMS].map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `flex h-full flex-col items-center justify-center gap-1 text-xs focus-visible:shadow-focus-in focus-visible:outline-none ${
                    isActive
                      ? 'font-bold text-ink shadow-[inset_0_2px_0_rgb(var(--torch))]'
                      : 'text-ink-dim'
                  }`
                }
              >
                {item.icon ? <NavIcon name={item.icon} /> : <PixelTorchLogo size={16} />}
                {item.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
