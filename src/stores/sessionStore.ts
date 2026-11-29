import { create } from 'zustand';

/** この起動の間だけ覚えておくこと（再読み込みで戻る） */
type SessionState = {
  /** ホームの「v1 の記録を読み込めませんでした」の帯を閉じた（設計書 3-3） */
  migrationBannerClosed: boolean;
  closeMigrationBanner: () => void;
};

export const useSessionStore = create<SessionState>()((set) => ({
  migrationBannerClosed: false,
  closeMigrationBanner: () => set({ migrationBannerClosed: true }),
}));
