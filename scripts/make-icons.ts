// PWA のアイコン（public/icons/）を、松明のタイル（src/domain/tiles/tileTable.ts）から作る（設計書 11-1）。
// 8×8 のドットを、近い点のまま拡大する。maskable は中央 60% に収める（周りは地の色）。
// 使い方: node scripts/make-icons.ts（絵を変えたときだけ。出力はコミットする）
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { crc32, deflateSync } from 'node:zlib';

import { PALETTE, SPRITES } from '../src/domain/tiles/tileTable.ts';
import { PUBLIC_DIR } from './lib/paths.ts';

/** 地の色（manifest の background_color と同じ） */
const BACKGROUND = '#0b0d12';

function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body) >>> 0);
  return Buffer.concat([len, body, crc]);
}

/** size×size の PNG。sprite を inner×inner に拡大して中央に置く */
export function iconPng(size: number, inner: number): Buffer {
  const sprite = SPRITES.torch;
  const bg = rgb(BACKGROUND);
  const offset = Math.floor((size - inner) / 2);
  const cell = inner / 8;
  const raw = Buffer.alloc((size * 3 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0; // フィルターなし
    for (let x = 0; x < size; x++) {
      let color = bg;
      const sx = Math.floor((x - offset) / cell);
      const sy = Math.floor((y - offset) / cell);
      if (x >= offset && y >= offset && sx >= 0 && sx < 8 && sy >= 0 && sy < 8) {
        color = rgb(PALETTE[sprite[sy][sx]]);
      }
      raw.set(color, y * (size * 3 + 1) + 1 + x * 3);
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // ビット深度
  ihdr[9] = 2; // RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const dir = path.join(PUBLIC_DIR, 'icons');
mkdirSync(dir, { recursive: true });
writeFileSync(path.join(dir, 'icon-192.png'), iconPng(192, 144));
writeFileSync(path.join(dir, 'icon-512.png'), iconPng(512, 384));
writeFileSync(path.join(dir, 'icon-maskable-512.png'), iconPng(512, 304));
console.log('make-icons: public/icons/ に3つ作りました');
