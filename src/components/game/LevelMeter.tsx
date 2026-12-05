// レベル表示（05-visual-design.md 7-9）。上の帯の右端。「Lv 7」＋目盛り10個＋「次まで 4 ステップ」
import { toNextText } from '@/domain/progress/level';
import { useLevel } from '@/hooks/useLevel';

export function LevelMeter({ compact = false }: { compact?: boolean }) {
  const info = useLevel();
  if (!info) return null;
  const filled = Math.min(10, Math.max(0, Math.floor(info.ratio * 10)));
  const next = toNextText(info.toNext);
  return (
    <div
      role="group"
      aria-label={`レベル ${info.level}。${next.replace('次まで', '次のレベルまであと')}`}
      className="flex shrink-0 items-center gap-2 border-l-2 border-line pl-3"
    >
      <span aria-hidden="true" className="font-display text-display-s text-torch-text">
        Lv {info.level}
      </span>
      <span aria-hidden="true" className="hidden gap-0.5 sm:flex">
        {Array.from({ length: 10 }, (_, i) => (
          <span
            key={i}
            className={`inline-block h-2.5 w-2 transition-colors duration-base ${i < filled ? 'bg-torch' : 'bg-line-strong'}`}
          />
        ))}
      </span>
      {!compact && (
        <span aria-hidden="true" className="hidden text-xs text-ink-faint lg:inline">
          {next}
        </span>
      )}
    </div>
  );
}
