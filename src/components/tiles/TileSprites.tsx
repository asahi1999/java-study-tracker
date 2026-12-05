// タイルの絵（8×8 ドット）を <symbol> で1回だけ定義する。画面のどこからでも <use href="#tile-wall"> で描ける。
// 設計書 8-2 は sprites.svg の1枚だが、ドットの表（src/domain/tiles/tileTable.ts）から作るほうが確かめやすいのでここで作る。
// おみやげの見た目（meta.settings.skins）を選んでいると、そのタイルの symbol をおみやげの形で描く（F-WORK-2）。
// おみやげの形は、見本に出すために #skin-<sprite> でも定義する
import { memo } from 'react';

import {
  PALETTE,
  SKIN_SPRITES,
  SPRITES,
  TILE_SYMBOLS,
  type TileName,
} from '@/domain/tiles/tileTable';

/** 同じ色が横に続くところは1つの矩形にまとめる */
function rects(rows: readonly string[]) {
  const out: { x: number; y: number; w: number; fill: string }[] = [];
  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      let w = 1;
      while (x + w < row.length && row[x + w] === ch) w++;
      out.push({ x, y, w, fill: PALETTE[ch] ?? PALETTE.k });
      x += w;
    }
  });
  return out;
}

function SpriteSymbol({ id, rows }: { id: string; rows: readonly string[] }) {
  return (
    <symbol id={id} viewBox="0 0 8 8" shapeRendering="crispEdges">
      {rects(rows).map((r) => (
        <rect key={`${r.x}-${r.y}`} x={r.x} y={r.y} width={r.w} height={1} fill={r.fill} />
      ))}
    </symbol>
  );
}

/** symbol の名前 → おみやげの形（選んでいるものだけ） */
function skinnedSymbols(skins: Record<string, string>, spriteOf: Record<string, string>) {
  const out = new Map<string, readonly string[]>();
  for (const [tile, giftId] of Object.entries(skins)) {
    const rows = SKIN_SPRITES[spriteOf[giftId] ?? giftId];
    if (!rows) continue;
    for (const symbol of TILE_SYMBOLS[tile as TileName] ?? [tile]) out.set(symbol, rows);
  }
  return out;
}

type Props = {
  /** タイルの名前 → おみやげの ID（meta.settings.skins） */
  skins?: Record<string, string>;
  /** おみやげの ID → sprite（gifts.yaml） */
  spriteOf?: Record<string, string>;
};

export const TileSprites = memo(function TileSprites({ skins = {}, spriteOf = {} }: Props) {
  const skinned = skinnedSymbols(skins, spriteOf);
  return (
    <svg aria-hidden="true" width="0" height="0" className="absolute h-0 w-0 overflow-hidden">
      <defs>
        {Object.entries(SPRITES).map(([name, rows]) => (
          <SpriteSymbol key={name} id={`tile-${name}`} rows={skinned.get(name) ?? rows} />
        ))}
        {Object.entries(SKIN_SPRITES).map(([name, rows]) => (
          <SpriteSymbol key={`skin-${name}`} id={`skin-${name}`} rows={rows} />
        ))}
        <radialGradient id="tile-torch-glow">
          <stop offset="0" stopColor="#f4a83d" stopOpacity="0.28" />
          <stop offset="1" stopColor="#f4a83d" stopOpacity="0" />
        </radialGradient>
      </defs>
    </svg>
  );
});
