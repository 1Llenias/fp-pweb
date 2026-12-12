import { BrowserRouter, Route, Routes } from 'react-router';
import { AdminRoute } from '@/components/AdminRoute';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { AuthProvider } from '@/context/AuthContext';
import { AdminDashboardPage } from '@/pages/AdminDashboardPage';
import { HomePage } from '@/pages/HomePage';
import { LoginPage } from '@/pages/LoginPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { RegisterPage } from '@/pages/RegisterPage';
import { KategoriFormPage } from '@/pages/kategori/KategoriFormPage';
import { KategoriListPage } from '@/pages/kategori/KategoriListPage';
import { AuditLogListPage } from '@/pages/admin/AuditLogListPage';
import { TrustScorePage } from '@/pages/admin/TrustScorePage';
import { ReminderPage } from '@/pages/admin/ReminderPage';

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/kategori" element={<KategoriListPage />} />
            <Route path="/kategori/baru" element={<KategoriFormPage />} />
            <Route path="/kategori/:id/edit" element={<KategoriFormPage />} />
          </Route>
          <Route element={<AdminRoute />}>
            <Route path="/admin" element={<AdminDashboardPage />} />
            <Route path="/admin/audit" element={<AuditLogListPage />} />
            <Route path="/admin/trust" element={<TrustScorePage />} />
            <Route path="/admin/reminder" element={<ReminderPage />} />
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
