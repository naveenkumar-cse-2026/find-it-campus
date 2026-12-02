import { lazy, Suspense } from 'react';
import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { ArrowRight, Loader2, Sparkles } from 'lucide-react';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { Card } from './components/ui/Card';
import { PageTransition } from './components/ui/PageTransition';
import { LandingPage } from './pages/public/LandingPage';
import { AboutPage } from './pages/public/AboutPage';
import { HowItWorksPage } from './pages/public/HowItWorksPage';
import { ContactPage } from './pages/public/ContactPage';
import { PrivacyPolicyPage } from './pages/public/PrivacyPolicyPage';
import { StudentLoginPage } from './pages/auth/StudentLoginPage';
import { StudentRegisterPage } from './pages/auth/StudentRegisterPage';
import { AdminLoginPage } from './pages/auth/AdminLoginPage';
import { StaffLoginPage } from './pages/auth/StaffLoginPage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';
import { ResetPasswordPage } from './pages/auth/ResetPasswordPage';
import { UnauthorizedPage } from './pages/auth/UnauthorizedPage';
import { ReportLostPage } from './pages/items/ReportLostPage';
import { ReportFoundPage } from './pages/items/ReportFoundPage';
import { BrowseLostPage } from './pages/items/BrowseLostPage';
import { BrowseFoundPage } from './pages/items/BrowseFoundPage';
import { ItemDetailsPage } from './pages/items/ItemDetailsPage';
import { StudentDashboardPage } from './pages/student/StudentDashboardPage';
import { ProfileSettingsPage } from './pages/student/ProfileSettingsPage';
import { ClaimManagementPage } from './pages/claims/ClaimManagementPage';

const NotificationsPage = lazy(
  () => import('./pages/notifications/NotificationsPage')
);
const AdminDashboardPage = lazy(() =>
  import('./pages/admin/AdminDashboardPage').then((m) => ({
    default: m.AdminDashboardPage,
  }))
);
const StaffDashboardPage = lazy(() =>
  import('./pages/staff/StaffDashboardPage').then((m) => ({
    default: m.StaffDashboardPage,
  }))
);

interface PlaceholderPageProps {
  title: string;
  subtitle: string;
  badge: string;
  description: string;
}

function CampusPageShell({
  title,
  subtitle,
  badge,
  description,
}: PlaceholderPageProps) {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 dark:bg-[#061020]">
      <Navbar />
      <main className="campus-grid-bg flex-1 px-4 py-12 sm:px-6 lg:px-8">
        <PageTransition className="mx-auto max-w-4xl">
          <Card padding="lg" className="shadow-md">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DBEAFE] px-3 py-1 text-xs font-semibold text-[#0A192F] dark:bg-[#1E3A5F] dark:text-[#60A5FA]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              {badge}
            </span>
            <h1 className="font-display mt-4 text-3xl font-bold text-[#0A192F] dark:text-white">
              {title}
            </h1>
            <p className="mt-2 text-base font-medium text-slate-600 dark:text-slate-300">
              {subtitle}
            </p>
            <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              {description}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/"
                className="inline-flex items-center gap-2 rounded-xl bg-[#0A192F] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#112240] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB]"
              >
                Back to Home
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/browse/lost"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-[#0A192F] transition-colors hover:bg-slate-50 dark:border-[#1E3A5F] dark:bg-[#112240] dark:text-slate-100 dark:hover:bg-[#1E3A5F]"
              >
                Browse Lost Items
              </Link>
            </div>
          </Card>
        </PageTransition>
      </main>
      <Footer />
    </div>
  );
}

function RouteFallbackSpinner() {
  return (
    <div
      className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-[#061020]"
      role="status"
      aria-label="Loading page"
    >
      <Loader2 className="h-8 w-8 animate-spin text-[#3B82F6]" aria-hidden="true" />
    </div>
  );
}

function AnimatedRoutes() {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <Suspense fallback={<RouteFallbackSpinner />}>
        <Routes location={location} key={location.pathname}>
        {/* Phase 1 Public Routes */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/how-it-works" element={<HowItWorksPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/privacy" element={<PrivacyPolicyPage />} />

        {/* Phase 1 Auth Routes */}
        <Route path="/login" element={<StudentLoginPage />} />
        <Route path="/register" element={<StudentRegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route path="/staff/login" element={<StaffLoginPage />} />
        <Route path="/unauthorized" element={<UnauthorizedPage />} />

        {/* Phase 2 Public Browse & Item Detail Routes */}
        <Route path="/browse/lost" element={<BrowseLostPage />} />
        <Route path="/lost" element={<BrowseLostPage />} />
        <Route path="/browse/found" element={<BrowseFoundPage />} />
        <Route path="/found" element={<BrowseFoundPage />} />
        <Route path="/items/:type/:id" element={<ItemDetailsPage />} />

        {/* Phase 2 Protected Student & Reporting Routes */}
        <Route
          path="/student"
          element={
            <ProtectedRoute allowedRoles={['student']}>
              <StudentDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute allowedRoles={['student', 'staff', 'admin']}>
              <StudentDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/report/lost"
          element={
            <ProtectedRoute>
              <ReportLostPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/report/found"
          element={
            <ProtectedRoute>
              <ReportFoundPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <ProfileSettingsPage />
            </ProtectedRoute>
          }
        />

        {/* Phase 4 Admin, Staff & Notifications Routes */}
        <Route
          path="/staff"
          element={
            <ProtectedRoute allowedRoles={['staff', 'admin']}>
              <StaffDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/claims"
          element={
            <ProtectedRoute>
              <ClaimManagementPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/notifications"
          element={
            <ProtectedRoute>
              <NotificationsPage />
            </ProtectedRoute>
          }
        />

        {/* Fallback 404 */}
        <Route
          path="*"
          element={
            <CampusPageShell
              badge="404 • Not Found"
              title="Page Not Found"
              subtitle="The campus page you requested could not be located."
              description="Check the URL or return to the Find It Campus home page."
            />
          }
        />
      </Routes>
      </Suspense>
    </AnimatePresence>
  );
}

export function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <AnimatedRoutes />
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

export default App;
