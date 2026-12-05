// Chrome の「アプリとしてインストール」（beforeinstallprompt）を覚えておき、準備の手順の画面のボタンから出す
import { useSyncExternalStore } from 'react';

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

let deferred: InstallPromptEvent | null = null;
let installed = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

/** 起動時に1回だけ呼ぶ */
export function listenInstallPrompt(win: Window = window): void {
  win.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e as InstallPromptEvent;
    notify();
  });
  win.addEventListener('appinstalled', () => {
    deferred = null;
    installed = true;
    notify();
  });
}

export type InstallState = { canPrompt: boolean; installed: boolean };

let snapshot: InstallState = { canPrompt: false, installed: false };
function getSnapshot(): InstallState {
  if (snapshot.canPrompt !== (deferred !== null) || snapshot.installed !== installed)
    snapshot = { canPrompt: deferred !== null, installed };
  return snapshot;
}

export function useInstallPrompt(): InstallState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    getSnapshot,
    getSnapshot,
  );
}

/** インストールの確認を出す。出せなければ false */
export async function promptInstall(): Promise<boolean> {
  if (!deferred) return false;
  const e = deferred;
  deferred = null;
  notify();
  await e.prompt();
  const choice = await e.userChoice;
  return choice.outcome === 'accepted';
}
