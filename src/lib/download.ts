/** 文字列をファイルとして保存させる（v1 の ExportData から移した） */
export function downloadText(text: string, fileName: string, type = 'application/json'): void {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  // クリックの処理が終わる前に URL を消すと、保存されないブラウザがあるので少し待つ
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}
