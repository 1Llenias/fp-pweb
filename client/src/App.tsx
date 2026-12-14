import { BrowserRouter, Route, Routes } from 'react-router';
import { AdminRoute } from '@/components/AdminRoute';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { AuthProvider } from '@/context/AuthContext';
import { CartProvider } from '@/context/CartContext';
import { AdminDashboardPage } from '@/pages/AdminDashboardPage';
import { HomePage } from '@/pages/HomePage';
import { LoginPage } from '@/pages/LoginPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { RegisterPage } from '@/pages/RegisterPage';
import { KategoriFormPage } from '@/pages/kategori/KategoriFormPage';
import { KategoriListPage } from '@/pages/kategori/KategoriListPage';
import { AlatDetailPage } from '@/pages/alat/AlatDetailPage';
import { AlatFormPage } from '@/pages/alat/AlatFormPage';
import { AlatListPage } from '@/pages/alat/AlatListPage';
import { AuditLogListPage } from '@/pages/admin/AuditLogListPage';
import { PeminjamanDetailPage } from '@/pages/admin/PeminjamanDetailPage';
import { PeminjamanListPage } from '@/pages/admin/PeminjamanListPage';
import { ReminderPage } from '@/pages/admin/ReminderPage';
import { TrustScorePage } from '@/pages/admin/TrustScorePage';
import { PengajuanDetailPage } from '@/pages/peminjaman/PengajuanDetailPage';
import { PengajuanFormPage } from '@/pages/peminjaman/PengajuanFormPage';
import { PengajuanSayaPage } from '@/pages/peminjaman/PengajuanSayaPage';
import { VerifyBeritaAcaraPage } from '@/pages/verify/VerifyBeritaAcaraPage';

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/verify/:kode" element={<VerifyBeritaAcaraPage />} />

            <Route element={<ProtectedRoute />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/kategori" element={<KategoriListPage />} />
              <Route path="/kategori/baru" element={<KategoriFormPage />} />
              <Route path="/kategori/:id/edit" element={<KategoriFormPage />} />
              <Route path="/alat" element={<AlatListPage />} />
              <Route path="/alat/baru" element={<AlatFormPage />} />
              <Route path="/alat/:id" element={<AlatDetailPage />} />
              <Route path="/alat/:id/edit" element={<AlatFormPage />} />
              <Route path="/peminjaman/saya" element={<PengajuanSayaPage />} />
              <Route path="/peminjaman/baru" element={<PengajuanFormPage />} />
              <Route path="/peminjaman/:id" element={<PengajuanDetailPage />} />
              <Route path="/peminjaman/:id/edit" element={<PengajuanFormPage />} />
            </Route>

            <Route element={<AdminRoute />}>
              <Route path="/admin" element={<AdminDashboardPage />} />
              <Route path="/admin/peminjaman" element={<PeminjamanListPage />} />
              <Route path="/admin/peminjaman/:id" element={<PeminjamanDetailPage />} />
              <Route path="/admin/audit" element={<AuditLogListPage />} />
              <Route path="/admin/trust" element={<TrustScorePage />} />
              <Route path="/admin/reminder" element={<ReminderPage />} />
            </Route>

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
