// ホームなどの枠（上の帯 56px。05-visual-design.md 7-10）。
// ナビは、できた画面（地図。フェーズ2）だけ出す。作品・図鑑・記録・設定とスマホ幅の下のバーはフェーズ3・4b
import { Link, NavLink, Outlet } from 'react-router-dom';

import { PixelTorchLogo } from '@/components/game/PixelTorchLogo';

export function AppLayout() {
  return (
    <div className="min-h-screen bg-bg">
      <header className="sticky top-0 z-10 border-b-2 border-line bg-topbar">
        <div className="mx-auto flex h-14 max-w-[1320px] items-center gap-3 px-4 md:px-8">
          <Link to="/" className="flex items-center gap-3 focus-visible:shadow-focus-in">
            <PixelTorchLogo size={32} />
            <span className="font-display text-display-s text-ink">Java ダンジョン工房</span>
          </Link>
          <nav aria-label="メイン" className="ml-auto">
            <ul className="flex items-center gap-1">
              <li>
                <NavLink
                  to="/map"
                  className={({ isActive }) =>
                    `block px-2.5 py-1.5 text-sm hover:bg-panel-2 hover:text-ink focus-visible:shadow-focus-in focus-visible:outline-none ${
                      isActive
                        ? 'font-bold text-ink shadow-[inset_0_-2px_0_rgb(var(--torch))]'
                        : 'text-ink-dim'
                    }`
                  }
                >
                  地図
                </NavLink>
              </li>
            </ul>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-[1320px] px-4 py-8 md:px-8">
        <Outlet />
      </main>
    </div>
  );
}
