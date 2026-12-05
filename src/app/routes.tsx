// URL と画面の対応（設計書 1-1）。ホーム・ステップ・地図・作品・図鑑・記録・設定。手元課題などはフェーズ5
import { Route, Routes } from 'react-router-dom';

import { DexPage } from '@/features/dex/DexPage';
import { HomePage } from '@/features/home/HomePage';
import { JournalPage } from '@/features/journal/JournalPage';
import { MapPage } from '@/features/map/MapPage';
import { SettingsPage } from '@/features/settings/SettingsPage';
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
        <Route path="works" element={<WorksPage />} />
        <Route path="dex" element={<DexPage />} />
        <Route path="journal" element={<JournalPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
