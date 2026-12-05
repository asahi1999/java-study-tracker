// ブラウザの判定（インストールの案内は Chrome だけに出す。F-SETUP-1、02-requirements.md N-BR-4）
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
