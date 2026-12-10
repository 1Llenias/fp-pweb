import { BrowserRouter, Route, Routes } from 'react-router';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { AuthProvider } from '@/context/AuthContext';
import { PeminjamanDetailPage } from '@/pages/admin/PeminjamanDetailPage';
import { PeminjamanListPage } from '@/pages/admin/PeminjamanListPage';
import { HomePage } from '@/pages/HomePage';
import { LoginPage } from '@/pages/LoginPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { RegisterPage } from '@/pages/RegisterPage';

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<HomePage />} />
            {/* TODO(anggota D): bungkus dengan guard role ADMIN (AdminRoute) setelah tersedia. */}
            <Route path="/admin/peminjaman" element={<PeminjamanListPage />} />
            <Route path="/admin/peminjaman/:id" element={<PeminjamanDetailPage />} />
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
