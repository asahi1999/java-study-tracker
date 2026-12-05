import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Markdown } from './Markdown';

describe('Markdown（学習者の文章。コードレビュー 2〜4a L-5）', () => {
  it('画像は読み込まず、文字として出す（外への通信をしない）', () => {
    const { container } = render(
      <Markdown text={'![猫](https://example.com/cat.png) です'} html="text" />,
    );
    expect(container.querySelector('img')).toBeNull();
    expect(screen.getByText(/［画像: 猫］ https:\/\/example\.com\/cat\.png/)).toBeInTheDocument();
  });

  it('消毒で URL が空になったリンクは、リンクにせず文字だけにする', () => {
    const { container } = render(
      <Markdown text={'[押す](javascript:alert(1)) と [公式](https://example.com)'} html="text" />,
    );
    const links = [...container.querySelectorAll('a')];
    expect(links.map((a) => a.getAttribute('href'))).toEqual(['https://example.com']);
    expect(screen.getByText('押す')).toBeInTheDocument();
  });

  it('教材の本文の画像はそのまま（同じオリジンのもの）', () => {
    const { container } = render(<Markdown text={'![地図](/map.png)'} />);
    expect(container.querySelector('img')?.getAttribute('src')).toBe('/map.png');
  });
});
