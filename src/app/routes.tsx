// URL と画面の対応（設計書 1-1）。ホーム・ステップ・手元課題・地図・作品・図鑑・記録・設定・準備の手順・ライセンス・クリアの受け取り。
// 最初の JS を小さくするため、ホーム以外の画面は開いたときに読む（N-PERF-2、設計書 11-1）。
// 分けたファイルも事前キャッシュに入るので、オフラインでも開ける
import { lazy, type ReactNode, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';

import { HomePage } from '@/features/home/HomePage';

import { AppLayout } from './layout/AppLayout';
import { NotFound } from './NotFound';

const StepPage = lazy(() =>
  import('@/features/step/StepPage').then((m) => ({ default: m.StepPage })),
);
const MapPage = lazy(() => import('@/features/map/MapPage').then((m) => ({ default: m.MapPage })));
const ProjectPage = lazy(() =>
  import('@/features/project/ProjectPage').then((m) => ({ default: m.ProjectPage })),
);
const WorksPage = lazy(() =>
  import('@/features/works/WorksPage').then((m) => ({ default: m.WorksPage })),
);
const DexPage = lazy(() => import('@/features/dex/DexPage').then((m) => ({ default: m.DexPage })));
const JournalPage = lazy(() =>
  import('@/features/journal/JournalPage').then((m) => ({ default: m.JournalPage })),
);
const SettingsPage = lazy(() =>
  import('@/features/settings/SettingsPage').then((m) => ({ default: m.SettingsPage })),
);
const SetupPage = lazy(() =>
  import('@/features/setup/SetupPage').then((m) => ({ default: m.SetupPage })),
);
const ClearPage = lazy(() =>
  import('@/features/clear/ClearPage').then((m) => ({ default: m.ClearPage })),
);
const LicensesPage = lazy(() =>
  import('@/features/licenses/LicensesPage').then((m) => ({ default: m.LicensesPage })),
);

function Loading() {
  return (
    <p role="status" className="p-8 text-sm text-ink-dim">
      読み込み中…
    </p>
  );
}

const page = (node: ReactNode) => <Suspense fallback={<Loading />}>{node}</Suspense>;

export function AppRoutes() {
  return (
    <Routes>
      <Route path="step/:stepId" element={page(<StepPage />)} />
      <Route element={<AppLayout />}>
        <Route index element={<HomePage />} />
        <Route path="map" element={page(<MapPage />)} />
        <Route path="project/:projectId" element={page(<ProjectPage />)} />
        <Route path="works" element={page(<WorksPage />)} />
        <Route path="dex" element={page(<DexPage />)} />
        <Route path="journal" element={page(<JournalPage />)} />
        <Route path="settings" element={page(<SettingsPage />)} />
        <Route path="setup" element={page(<SetupPage />)} />
        <Route path="licenses" element={page(<LicensesPage />)} />
        {/* クリアコードは「1/3」のように / を含むので、残り全部を受け取る（F-PROJ-6） */}
        <Route path="clear/*" element={page(<ClearPage />)} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
