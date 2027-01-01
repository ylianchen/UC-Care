import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import 'mdui/mdui.css';
import './index.css';

// Core MDUI layout & navigation components for Phase 1
import 'mdui/components/layout.js';
import 'mdui/components/layout-main.js';
import 'mdui/components/top-app-bar.js';
import 'mdui/components/top-app-bar-title.js';
import 'mdui/components/navigation-bar.js';
import 'mdui/components/navigation-bar-item.js';
import 'mdui/components/card.js';
import 'mdui/components/button.js';
import 'mdui/components/button-icon.js';
import 'mdui/components/segmented-button-group.js';
import 'mdui/components/segmented-button.js';
import 'mdui/components/chip.js';
import 'mdui/components/switch.js';
import 'mdui/components/collapse.js';
import 'mdui/components/collapse-item.js';
import 'mdui/components/list.js';
import 'mdui/components/list-item.js';
import 'mdui/components/divider.js';
import 'mdui/components/text-field.js';
import 'mdui/components/snackbar.js';
import 'mdui/components/dialog.js';

// Offline SVG icons for bottom navigation & Phase 3/4 views
import '@mdui/icons/edit-note--outlined.js';
import '@mdui/icons/edit-note.js';
import '@mdui/icons/event-note--outlined.js';
import '@mdui/icons/event-note.js';
import '@mdui/icons/show-chart--outlined.js';
import '@mdui/icons/show-chart.js';
import '@mdui/icons/medical-services--outlined.js';
import '@mdui/icons/medical-services.js';
import '@mdui/icons/check.js';
import '@mdui/icons/add.js';
import '@mdui/icons/expand-more.js';
import '@mdui/icons/medication.js';
import '@mdui/icons/chevron-left.js';
import '@mdui/icons/chevron-right.js';
import '@mdui/icons/restaurant.js';
import '@mdui/icons/science.js';
import '@mdui/icons/print.js';
import '@mdui/icons/download.js';
import '@mdui/icons/upload.js';
import '@mdui/icons/delete.js';
import '@mdui/icons/language.js';
import '@mdui/icons/keyboard-arrow-down.js';

import { I18nProvider } from './i18n/I18nContext.tsx';
import { initThemeSystem } from './theme/theme.ts';
import App from './App.tsx';

initThemeSystem();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <I18nProvider>
      <App />
    </I18nProvider>
  </StrictMode>,
);
