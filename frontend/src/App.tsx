import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { OpsGuardProvider } from './context/OpsGuardContext';
import { AppShell } from './components/AppShell';
import { DashboardPage } from './pages/DashboardPage';
import { TriageQueuePage } from './pages/TriageQueuePage';
import { AiIntelligencePage } from './pages/AiIntelligencePage';
import { PolicyLibraryPage } from './pages/PolicyLibraryPage';
import { AnalyticsPage, AuditHistoryPage, SettingsPage } from './pages/SecondaryPages';

export function App() {
  return (
    <OpsGuardProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<AppShell />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/triage-queue" element={<TriageQueuePage />} />
            <Route path="/ai-intelligence" element={<AiIntelligencePage />} />
            <Route path="/policy-library" element={<PolicyLibraryPage />} />
            <Route path="/analytics" element={<AnalyticsPage />} />
            <Route path="/audit-history" element={<AuditHistoryPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </OpsGuardProvider>
  );
}

export default App;
