import { Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';

import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import PostsPage from './pages/PostsPage';
import PostDetailPage from './pages/PostDetailPage';
import PostFormPage from './pages/PostFormPage';
import DashboardPage from './pages/DashboardPage';
import ProfilePage from './pages/ProfilePage';
import AdminPage from './pages/AdminPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import ReportsPage from './pages/ReportsPage';

// Blog CRUD (Supabase-backed)
import BlogsListPage from './pages/BlogsListPage';
import BlogDetailPage from './pages/BlogDetailPage';
import BlogFormPage from './pages/BlogFormPage';
import BlogSearchPage from './pages/BlogSearchPage';
import MyBlogsPage from './pages/MyBlogsPage';
import AdminCategoriesPage from './pages/AdminCategoriesPage';

function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col min-h-screen">
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Toaster position="top-right" toastOptions={{ duration: 3000, style: { fontSize: '14px' } }} />
      <Routes>
        {/* Auth pages */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Public */}
        <Route path="/" element={<Layout><HomePage /></Layout>} />
        <Route path="/posts" element={<Layout><PostsPage /></Layout>} />
        <Route path="/posts/:id" element={<Layout><PostDetailPage /></Layout>} />

        {/* Blog CRUD — public reading */}
        <Route path="/blogs" element={<Layout><BlogsListPage /></Layout>} />
        <Route path="/blogs/search" element={<Layout><BlogSearchPage /></Layout>} />
        <Route path="/blogs/:id" element={<Layout><BlogDetailPage /></Layout>} />

        {/* Blog CRUD — protected writing */}
        <Route path="/blogs/create" element={
          <Layout>
            <ProtectedRoute>
              <BlogFormPage mode="create" />
            </ProtectedRoute>
          </Layout>
        } />
        <Route path="/blogs/:id/edit" element={
          <Layout>
            <ProtectedRoute>
              <BlogFormPage mode="edit" />
            </ProtectedRoute>
          </Layout>
        } />
        <Route path="/my-blogs" element={
          <Layout>
            <ProtectedRoute>
              <MyBlogsPage />
            </ProtectedRoute>
          </Layout>
        } />

        {/* Protected — general */}
        <Route path="/dashboard" element={
          <Layout><ProtectedRoute><DashboardPage /></ProtectedRoute></Layout>
        } />
        <Route path="/profile" element={
          <Layout><ProtectedRoute><ProfilePage /></ProtectedRoute></Layout>
        } />
        <Route path="/posts/create" element={
          <Layout><ProtectedRoute><PostFormPage mode="create" /></ProtectedRoute></Layout>
        } />
        <Route path="/posts/:id/edit" element={
          <Layout><ProtectedRoute><PostFormPage mode="edit" /></ProtectedRoute></Layout>
        } />
        <Route path="/admin" element={
          <Layout><ProtectedRoute requireAdmin><AdminPage /></ProtectedRoute></Layout>
        } />
        <Route path="/admin/dashboard" element={
          <Layout><ProtectedRoute requireAdmin><AdminDashboardPage /></ProtectedRoute></Layout>
        } />
        <Route path="/admin/reports" element={
          <Layout><ProtectedRoute requireAdmin><ReportsPage /></ProtectedRoute></Layout>
        } />
        <Route path="/admin/categories" element={
          <Layout><ProtectedRoute requireAdmin><AdminCategoriesPage /></ProtectedRoute></Layout>
        } />
      </Routes>
    </AuthProvider>
  );
}
