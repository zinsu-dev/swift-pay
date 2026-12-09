import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppShell } from '@/components/AppShell';
import { HomePage } from '@/pages/HomePage';
import { SendPage } from '@/pages/SendPage';
import { TransactionsPage } from '@/pages/TransactionsPage';
import { AdminPage } from '@/pages/AdminPage';
import { DesignSystemPage } from '@/pages/DesignSystemPage';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<HomePage />} />
          <Route path="send" element={<SendPage />} />
          <Route path="transactions" element={<TransactionsPage />} />
          <Route path="admin" element={<AdminPage />} />
          <Route path="design-system" element={<DesignSystemPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
