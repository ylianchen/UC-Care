import { useRef, useState } from 'react';
import type { NavigationBar } from 'mdui/components/navigation-bar.js';
import { LanguageToggle } from './components/LanguageToggle.tsx';
import { LogTab } from './features/log/LogTab.tsx';
import { ReportTab } from './features/report/ReportTab.tsx';
import { TimelineTab } from './features/timeline/TimelineTab.tsx';
import { TrendsTab } from './features/trends/TrendsTab.tsx';
import { useMduiEvent } from './hooks/useMduiEvent.ts';
import { useI18n } from './i18n/useI18n.ts';
import { triggerHaptic } from './utils/haptics.ts';

export type AppTab = 'log' | 'timeline' | 'trends' | 'report';

function App() {
  const { t } = useI18n();
  const [activeTab, setActiveTab] = useState<AppTab>('log');
  const navBarRef = useRef<NavigationBar | null>(null);

  useMduiEvent(navBarRef, 'change', (event) => {
    const target = event.currentTarget as NavigationBar | null;
    const nextValue = target?.value as AppTab | undefined;
    if (nextValue && nextValue !== activeTab) {
      triggerHaptic(10);
      setActiveTab(nextValue);
    }
  });

  return (
    <>
      <mdui-layout className="uc-app-layout">
        <mdui-top-app-bar className="uc-top-app-bar uc-no-print" scroll-behavior="elevate">
          <mdui-top-app-bar-title>
            <span className="uc-top-bar-brand">
              <span className="uc-top-bar-pill">{t.tabHeaders[activeTab]}</span>
            </span>
          </mdui-top-app-bar-title>
          <LanguageToggle />
        </mdui-top-app-bar>

        <mdui-layout-main className="uc-layout-main">
          <div className="uc-main-container">
            {activeTab === 'log' && <LogTab />}
            {activeTab === 'timeline' && <TimelineTab />}
            {activeTab === 'trends' && <TrendsTab />}
            {activeTab === 'report' && <ReportTab />}
          </div>
        </mdui-layout-main>
      </mdui-layout>

      <mdui-navigation-bar
        ref={navBarRef}
        className="uc-nav-bar uc-no-print"
        value={activeTab}
        label-visibility="labeled"
      >
        <mdui-navigation-bar-item value="log">
          <mdui-icon-edit-note--outlined slot="icon"></mdui-icon-edit-note--outlined>
          <mdui-icon-edit-note slot="active-icon"></mdui-icon-edit-note>
          {t.tabs.log}
        </mdui-navigation-bar-item>
        <mdui-navigation-bar-item value="timeline">
          <mdui-icon-event-note--outlined slot="icon"></mdui-icon-event-note--outlined>
          <mdui-icon-event-note slot="active-icon"></mdui-icon-event-note>
          {t.tabs.timeline}
        </mdui-navigation-bar-item>
        <mdui-navigation-bar-item value="trends">
          <mdui-icon-show-chart--outlined slot="icon"></mdui-icon-show-chart--outlined>
          <mdui-icon-show-chart slot="active-icon"></mdui-icon-show-chart>
          {t.tabs.trends}
        </mdui-navigation-bar-item>
        <mdui-navigation-bar-item value="report">
          <mdui-icon-medical-services--outlined slot="icon"></mdui-icon-medical-services--outlined>
          <mdui-icon-medical-services slot="active-icon"></mdui-icon-medical-services>
          {t.tabs.report}
        </mdui-navigation-bar-item>
      </mdui-navigation-bar>
    </>
  );
}

export default App;
