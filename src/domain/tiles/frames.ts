// タイルの色とコマ送り（後続 F-TILE-3、設計書 8-1）。出力の中の、行の頭が "@@jq " の行を指示として読む。
// 指示はタイルの表示だけに使う（判定は出力の文字をそのまま比べる。手元の JDK でもそのまま文字で出る）
//   @@jq frame              … ここまでを1コマにする（コマ送り）
//   @@jq color <x> <y> <色>  … 今のコマの x 列 y 行（0 始まり。全角は2列）のマスに色を重ねる
// 色: red・blue・green・yellow・purple・white

export const DIRECTIVE_MARK = '@@jq ';

/** 重ねる色（05-visual-design.md 6-2 のタイルの色から） */
export const TINT_COLORS = {
  red: '#f08f70',
  blue: '#6fb3d9',
  green: '#86c79f',
  yellow: '#f2cc60',
  purple: '#b8a2f2',
  white: '#ece4d3',
} as const;
export type TintColor = keyof typeof TINT_COLORS;

export type Tint = { x: number; y: number; color: TintColor };
export type Frame = { text: string; tints: Tint[] };

/** コマの数の上限（これを超えた分は捨てて、知らせる） */
export const MAX_FRAMES = 200;

export type FramesResult = {
  frames: Frame[];
  /** 指示を1つでも含んでいたか（含まなければ、ふだんの1枚の絵） */
  hasDirectives: boolean;
  /** 読めなかった指示など（画面に1行ずつ出す。最初の5件まで） */
  notes: string[];
};

function isTint(color: string): color is TintColor {
  return Object.hasOwn(TINT_COLORS, color);
}

/** 出力をコマに分ける。指示の行は絵から取り除く */
export function splitFrames(output: string): FramesResult {
  const lines = output.replace(/\r\n?/g, '\n').split('\n');
  const frames: Frame[] = [];
  const notes: string[] = [];
  let hasDirectives = false;
  let current: string[] = [];
  let tints: Tint[] = [];
  let truncated = false;
  const note = (text: string) => {
    if (notes.length < 5) notes.push(text);
  };
  const flush = () => {
    if (frames.length >= MAX_FRAMES) {
      truncated = true;
      return;
    }
    frames.push({ text: current.length > 0 ? `${current.join('\n')}\n` : '', tints });
  };
  lines.forEach((line, i) => {
    // 最後の改行のあとの空の行は数えない
    if (i === lines.length - 1 && line === '') return;
    if (!line.startsWith(DIRECTIVE_MARK)) {
      current.push(line);
      return;
    }
    hasDirectives = true;
    const words = line.slice(DIRECTIVE_MARK.length).trim().split(/\s+/);
    if (words[0] === 'frame' && words.length === 1) {
      flush();
      current = [];
      tints = [];
    } else if (words[0] === 'color' && words.length === 4) {
      const x = Number(words[1]);
      const y = Number(words[2]);
      const color = words[3];
      if (Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && isTint(color)) {
        tints.push({ x, y, color });
      } else {
        note(`読めない色の指示: ${line.trim()}（例: @@jq color 2 1 red）`);
      }
    } else {
      note(`知らない指示: ${line.trim()}`);
    }
  });
  // 最後の frame のあとに何も無ければ、空のコマは足さない
  if (current.length > 0 || tints.length > 0 || frames.length === 0) flush();
  if (truncated) note(`コマが多すぎるので、最初の ${MAX_FRAMES} コマだけ出します`);
  return { frames, hasDirectives, notes };
}
