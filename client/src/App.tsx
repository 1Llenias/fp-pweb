import { BrowserRouter, Route, Routes } from 'react-router';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { AuthProvider } from '@/context/AuthContext';
import { HomePage } from '@/pages/HomePage';
import { LoginPage } from '@/pages/LoginPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { RegisterPage } from '@/pages/RegisterPage';
import { KategoriFormPage } from '@/pages/kategori/KategoriFormPage';
import { KategoriListPage } from '@/pages/kategori/KategoriListPage';
import { AlatDetailPage } from '@/pages/alat/AlatDetailPage';
import { AlatFormPage } from '@/pages/alat/AlatFormPage';
import { AlatListPage } from '@/pages/alat/AlatListPage';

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
            <Route path="/alat" element={<AlatListPage />} />
            <Route path="/alat/baru" element={<AlatFormPage />} />
            <Route path="/alat/:id" element={<AlatDetailPage />} />
            <Route path="/alat/:id/edit" element={<AlatFormPage />} />
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
