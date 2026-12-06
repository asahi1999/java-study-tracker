// 文字とタイルの対応・色・8×8 ドットの形（設計書 8-2、05-visual-design.md 6-2 が正本）。
// 描画（SVG の symbol）は src/components/tiles/ がこの表から作る

export type TileName =
  | 'void'
  | 'floor'
  | 'wall'
  | 'door'
  | 'hero'
  | 'stairs-down'
  | 'stairs-up'
  | 'torch'
  | 'gold'
  | 'potion'
  | 'chest'
  | 'water'
  | 'trap'
  | 'grass'
  | 'pillar'
  | 'bar-full'
  | 'bar-empty'
  | 'bar-cap'
  | 'digit'
  | 'glyph'
  // 魔物（後続 F-TILE-2）。問題の tiles で英大文字に割り当てたときだけ使う
  | MonsterTile;

/** 魔物のタイル（src/content/schema.ts の MONSTER_TILES と同じ並び） */
export const MONSTER_TILE_NAMES = [
  'slime',
  'bat',
  'skeleton',
  'chaser',
  'ghost',
  'dragon',
  'npc',
] as const;
export type MonsterTile = (typeof MONSTER_TILE_NAMES)[number];

function isMonster(name: string): name is MonsterTile {
  return (MONSTER_TILE_NAMES as readonly string[]).includes(name);
}

const CHAR_TILES: Record<string, TileName> = {
  ' ': 'void',
  '.': 'floor',
  '#': 'wall',
  '+': 'door',
  '@': 'hero',
  '>': 'stairs-down',
  '<': 'stairs-up',
  '*': 'torch',
  $: 'gold',
  '!': 'potion',
  '&': 'chest',
  '~': 'water',
  '^': 'trap',
  '%': 'grass',
  '|': 'pillar',
  '=': 'bar-full',
  '-': 'bar-empty',
  '[': 'bar-cap',
  ']': 'bar-cap',
};

/**
 * 文字 → タイル。tiles は問題の前書きの割り当て（英大文字 → 魔物の名前。後続 F-TILE-2）。
 * 割り当てていない英大文字は「文字」のまま
 */
export function tileOf(ch: string, tiles: Readonly<Record<string, string>> = {}): TileName {
  const monster = /^[A-Z]$/.test(ch) ? tiles[ch] : undefined;
  if (monster && isMonster(monster)) return monster;
  if (ch >= '0' && ch <= '9') return 'digit';
  return CHAR_TILES[ch] ?? 'glyph';
}

/** 読み上げと凡例の名前 */
export const TILE_LABELS: Record<TileName, string> = {
  void: '闇',
  floor: '床',
  wall: '壁',
  door: '扉',
  hero: '勇者',
  'stairs-down': '下り階段',
  'stairs-up': '上り階段',
  torch: '松明',
  gold: '金貨',
  potion: '薬',
  chest: '宝箱',
  water: '水',
  trap: '罠',
  grass: '草',
  pillar: '柱',
  'bar-full': 'バー（満）',
  'bar-empty': 'バー（空）',
  'bar-cap': 'バーの端',
  digit: '数字',
  glyph: '文字',
  slime: 'スライム',
  bat: 'コウモリ',
  skeleton: 'ガイコツ',
  chaser: '追ってくる魔物',
  ghost: 'ゆうれい',
  dragon: 'ドラゴン',
  npc: '村人',
};

/** 読み上げで先に言う順（目立つもの → 地形） */
export const TILE_ORDER: TileName[] = [
  'hero',
  ...MONSTER_TILE_NAMES,
  'stairs-down',
  'stairs-up',
  'torch',
  'gold',
  'potion',
  'chest',
  'trap',
  'door',
  'water',
  'grass',
  'pillar',
  'bar-full',
  'bar-empty',
  'bar-cap',
  'digit',
  'glyph',
  'wall',
  'floor',
  'void',
];

/** ドットの色（1文字 → 色）。05-visual-design.md 6-2 の値 */
export const PALETTE: Record<string, string> = {
  k: '#121019', // 闇
  d: '#24212f', // 床の地
  e: '#6f6890', // 床の粒
  j: '#221f2d', // 目地・枠
  s: '#7a7399', // 石
  S: '#8a83ad', // 石の明るい面
  b: '#b5793f', // 扉の板
  T: '#f4a83d', // 取っ手・金具・炎・勇者の体
  p: '#ece4d3', // 顔・光・括弧
  m: '#86c79f', // 下り階段・草・バー（満）
  w: '#6fb3d9', // 上り階段
  D: '#4a4462', // 松明の暗い壁
  f: '#ffe2a0', // 炎の芯
  h: '#7a5634', // 柄
  a: '#3b3550', // 消えた松明（灰）
  g: '#f2cc60', // 金貨
  G: '#c08a3e', // 金貨の影・宝箱の木
  P: '#f28cb1', // 薬
  W: '#1f4a66', // 水の地
  v: '#a9dcf5', // 波
  r: '#f08f70', // 罠
  L: '#1e3326', // 草の地
  q: '#b2abc2', // 柱
  M: '#86c79f', // バー（満）
  n: '#5d9a76', // バー（満）の影
  E: '#3d3854', // バー（空）
  R: '#b8694a', // れんが（おみやげ）
  B: '#d0845f', // れんがの明るい面（おみやげ）
  u: '#b8a2f2', // 魔物の体（rune の明るい色）
  U: '#8f78d8', // 魔物の輪郭・影
};

/** 文字のタイルの地と文字の色（数字・そのほか） */
export const GLYPH_COLORS = {
  ground: '#1a1824',
  digit: '#ece4d3',
  glyph: '#b2abc2',
} as const;

/** 8×8 ドットの形。1文字が1ドット（PALETTE のキー） */
export const SPRITES: Record<string, readonly string[]> = {
  void: [
    'kkkkkkkk',
    'kkkkkkkk',
    'kkkkkkkk',
    'kkkkkkkk',
    'kkkkkkkk',
    'kkkkkkkk',
    'kkkkkkkk',
    'kkkkkkkk',
  ],
  // 床の粒は2種類を市松に置き、行ごとに位置がずれて見えるようにする
  'floor-a': [
    'dddddddd',
    'dddddedd',
    'dddddddd',
    'dedddddd',
    'dddddddd',
    'dddddddd',
    'dddedddd',
    'dddddddd',
  ],
  'floor-b': [
    'dddddddd',
    'dddddddd',
    'dddddded',
    'dddddddd',
    'dddddddd',
    'ddeddddd',
    'dddddddd',
    'dddddddd',
  ],
  wall: [
    'SSSSjSSS',
    'ssssjsss',
    'ssssjsss',
    'jjjjjjjj',
    'SjSSSSSS',
    'sjssssss',
    'sjssssss',
    'jjjjjjjj',
  ],
  door: [
    'jjjjjjjj',
    'jbbbbbbj',
    'jbbbbbbj',
    'jbbbbbbj',
    'jbbbbTbj',
    'jbbbbbbj',
    'jbbbbbbj',
    'jjjjjjjj',
  ],
  hero: [
    'ddTTTTTd',
    'ddTpppTd',
    'ddTpppTd',
    'dTTTTTTd',
    'TTTTTTTT',
    'dTTTTTTd',
    'ddTddTdd',
    'ddTddTdd',
  ],
  'stairs-down': [
    'dddddddd',
    'mmmddddd',
    'kkkddddd',
    'kkkmmmdd',
    'kkkkkkdd',
    'kkkkkkmm',
    'kkkkkkkk',
    'kkkkkkkk',
  ],
  'stairs-up': [
    'dddddddd',
    'dddddwww',
    'dddddwdd',
    'ddwwwwdd',
    'ddwddddd',
    'wwwddddd',
    'wddddddd',
    'dddddddd',
  ],
  torch: [
    'DDDfDDDD',
    'DDTfTDDD',
    'DDTTTDDD',
    'jjjhjjjj',
    'DjDhDDDD',
    'DjDhDDDD',
    'DjDDDDDD',
    'jjjjjjjj',
  ],
  'torch-unlit': [
    'DDDDDDDD',
    'DDDaDDDD',
    'DDaaaDDD',
    'jjjhjjjj',
    'DjDhDDDD',
    'DjDhDDDD',
    'DjDDDDDD',
    'jjjjjjjj',
  ],
  gold: [
    'dddddddd',
    'ddggggdd',
    'dgggggGd',
    'dgggggGd',
    'dgggggGd',
    'dgggggGd',
    'ddGGGGdd',
    'dddddddd',
  ],
  potion: [
    'dddddddd',
    'dddPPddd',
    'dddPPddd',
    'ddPPPPdd',
    'dPpPPPPd',
    'dPPPPPPd',
    'ddPPPPdd',
    'dddddddd',
  ],
  chest: [
    'dddddddd',
    'dddddddd',
    'dGGGGGGd',
    'dTTTTTTd',
    'dGGTTGGd',
    'dGGGGGGd',
    'dGGGGGGd',
    'dddddddd',
  ],
  water: [
    'WWWWWWWW',
    'WvvWWWWW',
    'WWWWWWWW',
    'WWWWvvWW',
    'WWWWWWWW',
    'WvvWWWWW',
    'WWWWWWWW',
    'WWWWWvvW',
  ],
  trap: [
    'dddddddd',
    'dddddddd',
    'dddddddd',
    'drddrddr',
    'rrrrrrrr',
    'dddddddd',
    'dddddddd',
    'dddddddd',
  ],
  grass: [
    'LLLLLLLL',
    'LLmLLLLL',
    'LmmmLLmL',
    'LLmLLmmm',
    'LLLLLmLL',
    'LLmLLLLL',
    'LmmmLLLL',
    'LLLLLLLL',
  ],
  pillar: [
    'dqqqqqsd',
    'ddqqqsdd',
    'ddqqqsdd',
    'ddqqqsdd',
    'ddqqqsdd',
    'ddqqqsdd',
    'ddqqqsdd',
    'dqqqqqsd',
  ],
  'bar-full': [
    'MMMMMMMM',
    'MMMMMMMM',
    'MMMMMMMM',
    'MMMMMMMM',
    'MMMMMMMM',
    'MMMMMMMM',
    'MMMMMMMM',
    'nnnnnnnn',
  ],
  'bar-empty': [
    'EEEEEEEE',
    'EEEEEEEE',
    'EEEEEEEE',
    'EEEEEEEE',
    'EEEEEEEE',
    'EEEEEEEE',
    'EEEEEEEE',
    'EEEEEEEE',
  ],
  'bar-cap-l': [
    'kkpppkkk',
    'kkpkkkkk',
    'kkpkkkkk',
    'kkpkkkkk',
    'kkpkkkkk',
    'kkpkkkkk',
    'kkpkkkkk',
    'kkpppkkk',
  ],
  'bar-cap-r': [
    'kkkpppkk',
    'kkkkkpkk',
    'kkkkkpkk',
    'kkkkkpkk',
    'kkkkkpkk',
    'kkkkkpkk',
    'kkkkkpkk',
    'kkkpppkk',
  ],
  // 魔物（後続 F-TILE-2。問題の tiles で英大文字に割り当てる）。地は床、図は rune 系（05-visual-design.md 6-2）
  slime: [
    'dddddddd',
    'dddddddd',
    'dddUUddd',
    'ddUuuUdd',
    'dUukukUd',
    'dUuuuuUd',
    'UUUUUUUU',
    'dddddddd',
  ],
  bat: [
    'dddddddd',
    'UddddddU',
    'UUdUUdUU',
    'UuUuuUuU',
    'dUuukuUd',
    'ddUuuUdd',
    'dddUUddd',
    'dddddddd',
  ],
  skeleton: [
    'ddpppddd',
    'dpkpkpdd',
    'ddpppddd',
    'dpdpdpdd',
    'ddpppddd',
    'ddpdpddd',
    'dpdddpdd',
    'dddddddd',
  ],
  chaser: [
    'ddUUUUdd',
    'dUuuuuUd',
    'Uururuud',
    'UuuuuuUd',
    'dUuUuUdd',
    'dUdUdUdd',
    'Uddddddd',
    'dddddddd',
  ],
  ghost: [
    'ddpppddd',
    'dpppppdd',
    'pkpkpppd',
    'pppppppd',
    'pppppppd',
    'pppppppd',
    'pdpdpdpd',
    'dddddddd',
  ],
  dragon: [
    'dddddUUd',
    'ddddUuku',
    'UddUuuuu',
    'uUUuuUdd',
    'duuuuuUd',
    'dduUuUUd',
    'ddUdUddd',
    'dddddddd',
  ],
  npc: [
    'ddTTTddd',
    'ddpppddd',
    'ddpkpddd',
    'dwwwwwdd',
    'wdwwwdwd',
    'ddwwwddd',
    'ddwdwddd',
    'dddddddd',
  ],
};

/**
 * 宝箱のおみやげの見た目（gifts.yaml の sprite。設計書 6-5・9-5）。タイルの見た目だけを替える。
 * 設定（meta.settings.skins）で選ぶと、そのタイルの symbol をこの形で描く
 */
export const SKIN_SPRITES: Record<string, readonly string[]> = {
  'floor-moss': [
    'dddddddd',
    'ddnddddd',
    'dnmndddd',
    'ddnddddd',
    'dddddndd',
    'ddddnmnd',
    'dddddndd',
    'dddddddd',
  ],
  'wall-brick': [
    'BBBBjBBB',
    'RRRRjRRR',
    'RRRRjRRR',
    'jjjjjjjj',
    'BjBBBBBB',
    'RjRRRRRR',
    'RjRRRRRR',
    'jjjjjjjj',
  ],
};

/** タイルの名前 → そのタイルを描く symbol（床は粒の位置が違う2枚） */
export const TILE_SYMBOLS: Partial<Record<TileName, string[]>> = {
  floor: ['floor-a', 'floor-b'],
  'bar-cap': ['bar-cap-l', 'bar-cap-r'],
};

/** 図と地の組（Vitest で 3:1 以上を確かめる。05-visual-design.md 6-2） */
export const CONTRAST_PAIRS: { tile: string; ground: string; figure: string }[] = [
  { tile: 'floor（粒 対 闇）', ground: PALETTE.k, figure: PALETTE.e },
  { tile: 'wall（石 対 床の地）', ground: PALETTE.d, figure: PALETTE.s },
  { tile: 'door', ground: PALETTE.j, figure: PALETTE.b },
  { tile: 'hero', ground: PALETTE.d, figure: PALETTE.T },
  { tile: 'stairs-down', ground: PALETTE.d, figure: PALETTE.m },
  { tile: 'stairs-up', ground: PALETTE.d, figure: PALETTE.w },
  { tile: 'torch', ground: PALETTE.D, figure: PALETTE.T },
  { tile: 'gold', ground: PALETTE.d, figure: PALETTE.g },
  { tile: 'potion', ground: PALETTE.d, figure: PALETTE.P },
  { tile: 'chest', ground: PALETTE.d, figure: PALETTE.G },
  { tile: 'water', ground: PALETTE.W, figure: PALETTE.v },
  { tile: 'trap', ground: PALETTE.d, figure: PALETTE.r },
  { tile: 'grass', ground: PALETTE.L, figure: PALETTE.m },
  { tile: 'pillar', ground: PALETTE.d, figure: PALETTE.q },
  { tile: 'bar（満 対 空）', ground: PALETTE.E, figure: PALETTE.M },
  { tile: 'bar-cap', ground: PALETTE.k, figure: PALETTE.p },
  { tile: 'floor-moss（苔 対 床の地）', ground: PALETTE.d, figure: PALETTE.n },
  { tile: 'wall-brick（れんが 対 床の地）', ground: PALETTE.d, figure: PALETTE.R },
  { tile: '魔物の体（slime など 対 床の地）', ground: PALETTE.d, figure: PALETTE.u },
  { tile: '魔物の輪郭（対 床の地）', ground: PALETTE.d, figure: PALETTE.U },
  { tile: 'skeleton・ghost（骨 対 床の地）', ground: PALETTE.d, figure: PALETTE.p },
  { tile: 'npc（服 対 床の地）', ground: PALETTE.d, figure: PALETTE.w },
  { tile: 'digit', ground: GLYPH_COLORS.ground, figure: GLYPH_COLORS.digit },
  { tile: 'glyph', ground: GLYPH_COLORS.ground, figure: GLYPH_COLORS.glyph },
];

/** 16進の色どうしのコントラスト比（WCAG の相対輝度） */
export function contrastRatio(a: string, b: string): number {
  const lum = (hex: string) => {
    const n = Number.parseInt(hex.slice(1), 16);
    const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
      const c = v / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
