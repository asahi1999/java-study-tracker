/** クリップボードに文字を入れる。使えない・断られたときは false（呼ぶ側が、選択した文章を見せる） */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (!navigator.clipboard?.writeText) return false;
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/** 新しいタブで開く（開いた先からこのページを触れないように noopener） */
export function openInNewTab(url: string): void {
  window.open(url, '_blank', 'noopener');
}
