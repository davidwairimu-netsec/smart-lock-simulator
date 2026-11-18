import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { Overview } from './pages/Overview';
import { SmartLock } from './pages/SmartLock';
import { Authentication } from './pages/Authentication';
import { UserManagement } from './pages/UserManagement';
import { AccessControl } from './pages/AccessControl';
import { SecurityMonitoring } from './pages/SecurityMonitoring';
import { ActivityLogs } from './pages/ActivityLogs';
import { SecurityTestingLab } from './pages/SecurityTestingLab';
import { SystemSettings } from './pages/SystemSettings';
export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<Overview />} />
          <Route path="smart-lock" element={<SmartLock />} />
          <Route path="authentication" element={<Authentication />} />
          <Route path="users" element={<UserManagement />} />
          <Route path="access-control" element={<AccessControl />} />
          <Route path="monitoring" element={<SecurityMonitoring />} />
          <Route path="logs" element={<ActivityLogs />} />
          <Route path="testing" element={<SecurityTestingLab />} />
          <Route path="settings" element={<SystemSettings />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
