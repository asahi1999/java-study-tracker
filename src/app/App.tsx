// v2 のアプリの入口
import { useState } from 'react';
import { HashRouter } from 'react-router-dom';

import { TileSprites } from '@/components/tiles/TileSprites';
import { LoadingScreen } from '@/components/ui/LoadingScreen';
import { createGeneratedContent } from '@/content/loader';
import { saveJavaSupport } from '@/db/v2/meta';
import { browserHarness } from '@/runtime/java/harnessSources';
import { createUnsupportedRunner, isWasmGcSupported } from '@/runtime/java/support';
import { createTeavmRunner } from '@/runtime/java/teavmRunner';

import { AppRoutes } from './routes';
import { type AppServices, ServicesProvider } from './services';
import { Toaster } from './Toaster';
import { useApplyTheme } from './useApplyTheme';
import { useBoot } from './useBoot';

function createServices(): { services: AppServices; supported: boolean } {
  const supported = isWasmGcSupported();
  return {
    supported,
    services: {
      runner: supported
        ? createTeavmRunner({
            baseUrl: import.meta.env.BASE_URL,
            harness: browserHarness,
            // 最初の準備で Hello を動かして確かめ、結果を meta.java に残す（設計書 4-9、N-BR-1）
            helloCheck: true,
            onSupportChecked: (ok, detail) =>
              void saveJavaSupport(ok ? 'ok' : 'unsupported', new Date().toISOString(), detail),
          })
        : createUnsupportedRunner(),
      content: createGeneratedContent(),
      now: () => new Date(),
    },
  };
}

export function AppShell({ services, supported }: { services: AppServices; supported: boolean }) {
  const boot = useBoot(services, supported);
  useApplyTheme();

  if (boot.status === 'loading') {
    return (
      <>
        <TileSprites />
        <LoadingScreen />
      </>
    );
  }
  if (boot.status === 'error') {
    return (
      <div role="alert" className="p-8">
        <p className="text-base">{boot.message}</p>
        <button type="button" className="mt-4 underline" onClick={() => window.location.reload()}>
          再読み込み
        </button>
      </div>
    );
  }
  return (
    <ServicesProvider services={services}>
      <TileSprites />
      {/* GitHub Pages はサーバー側で URL を書き換えられないので、# 以降で画面を切り替える */}
      <HashRouter>
        <AppRoutes />
        <Toaster />
      </HashRouter>
    </ServicesProvider>
  );
}

export default function App() {
  const [{ services, supported }] = useState(createServices);
  return <AppShell services={services} supported={supported} />;
}
