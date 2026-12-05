// クリアの表示の中の「Lv 4 → 5」と、手に入れた技カード（05-visual-design.md 7-9、02-requirements.md 4-2 の 4）
import { Link } from 'react-router-dom';

import type { ClearRewards } from '@/db/v2/rewards';

export function RewardLine({ rewards }: { rewards: ClearRewards | null | undefined }) {
  if (!rewards || (!rewards.levelUp && rewards.cards.length === 0)) return null;
  return (
    <div className="mt-3 grid gap-2">
      {rewards.levelUp && (
        <p className="font-display text-display-s text-moss">
          Lv {rewards.levelUp.from} → {rewards.levelUp.to}
        </p>
      )}
      {rewards.cards.length > 0 && (
        <p className="flex flex-wrap items-center gap-2 text-xs text-ink-dim">
          技カード
          {rewards.cards.map((c) => (
            <Link
              key={c.id}
              to="/dex"
              aria-label={`${c.name}（銅）`}
              className="notch-2 bg-panel-2 px-2 py-1 font-mono text-torch-text hover:bg-line focus-visible:shadow-focus-in focus-visible:outline-none"
            >
              {c.name}
              <span className="ml-1 font-sans text-ink-dim">銅</span>
            </Link>
          ))}
          を手に入れました
        </p>
      )}
    </div>
  );
}
