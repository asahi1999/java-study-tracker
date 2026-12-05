// URL と画面の対応（設計書 1-1）。ホーム・ステップ・手元課題・地図・作品・図鑑・記録・設定・準備の手順・ライセンス
import { Route, Routes } from 'react-router-dom';

import { DexPage } from '@/features/dex/DexPage';
import { HomePage } from '@/features/home/HomePage';
import { JournalPage } from '@/features/journal/JournalPage';
import { LicensesPage } from '@/features/licenses/LicensesPage';
import { MapPage } from '@/features/map/MapPage';
import { ProjectPage } from '@/features/project/ProjectPage';
import { SettingsPage } from '@/features/settings/SettingsPage';
import { SetupPage } from '@/features/setup/SetupPage';
import { StepPage } from '@/features/step/StepPage';
import { WorksPage } from '@/features/works/WorksPage';

import { AppLayout } from './layout/AppLayout';
import { NotFound } from './NotFound';

export function AppRoutes() {
  return (
    <Routes>
      <Route path="step/:stepId" element={<StepPage />} />
      <Route element={<AppLayout />}>
        <Route index element={<HomePage />} />
        <Route path="map" element={<MapPage />} />
        <Route path="project/:projectId" element={<ProjectPage />} />
        <Route path="works" element={<WorksPage />} />
        <Route path="dex" element={<DexPage />} />
        <Route path="journal" element={<JournalPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="setup" element={<SetupPage />} />
        <Route path="licenses" element={<LicensesPage />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
