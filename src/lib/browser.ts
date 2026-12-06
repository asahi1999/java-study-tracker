// ブラウザの判定（インストールの案内は Chrome だけに出す。F-SETUP-1、02-requirements.md N-BR-4）と、フォーカスのある場所
type UaData = { brands?: { brand: string }[] };

export function isChrome(nav: Navigator = navigator): boolean {
  const data = (nav as Navigator & { userAgentData?: UaData }).userAgentData;
  if (data?.brands) return data.brands.some((b) => b.brand === 'Google Chrome');
  const ua = nav.userAgent;
  return /Chrome\//.test(ua) && !/Edg\/|OPR\/|SamsungBrowser/.test(ua);
}

/** インストールしたアプリ（PWA）として開いているか */
export function isStandalone(win: Window = window): boolean {
  return win.matchMedia?.('(display-mode: standalone)').matches ?? false;
}

/** 文字を入れる欄にフォーカスがあるか。画面の読み込みのあとで自動でフォーカスを置くとき、入力の途中の欄から奪わないために見る */
export function isEditingText(doc: Document = document): boolean {
  const active = doc.activeElement;
  if (!(active instanceof HTMLElement)) return false;
  return (
    active instanceof HTMLInputElement ||
    active instanceof HTMLTextAreaElement ||
    active instanceof HTMLSelectElement ||
    active.isContentEditable
  );
}
