// 下のバーのドットのアイコン（8×8 を 16px で。05-visual-design.md 7-10）
import type { NavIconName } from './navigation';

const DOTS: Record<NavIconName, string[]> = {
  // 折った地図
  map: [
    '##.##.##',
    '#.##.###',
    '#.#..#.#',
    '#.#..#.#',
    '#.#..#.#',
    '#.#..#.#',
    '###.##.#',
    '##.##.##',
  ],
  // 額に入った絵（作品）
  works: [
    '########',
    '#......#',
    '#.#....#',
    '#......#',
    '#...#..#',
    '#..###.#',
    '#.#####.',
    '########',
  ],
  // カードの束（図鑑）
  dex: [
    '..######',
    '..#....#',
    '######.#',
    '#....#.#',
    '#.##.#.#',
    '#....###',
    '#.##.#..',
    '######..',
  ],
  // 開いた帳面
  journal: [
    '........',
    '###..###',
    '#..##..#',
    '#.#.#.##',
    '#..##..#',
    '#.#.#.##',
    '###..###',
    '........',
  ],
  // 歯車
  settings: [
    '...##...',
    '.#.##.#.',
    '..####..',
    '###..###',
    '###..###',
    '..####..',
    '.#.##.#.',
    '...##...',
  ],
};

export function NavIcon({ name }: { name: NavIconName }) {
  const rects = DOTS[name].flatMap((row, y) =>
    [...row].map((c, x) =>
      c === '#' ? <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} /> : null,
    ),
  );
  return (
    <svg
      aria-hidden="true"
      width={16}
      height={16}
      viewBox="0 0 8 8"
      shapeRendering="crispEdges"
      fill="currentColor"
    >
      {rects}
    </svg>
  );
}
