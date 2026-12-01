import { Link, useLocation } from 'react-router-dom';
import { Home, LayoutDashboard, LogIn, ShieldAlert } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import type { UserRole } from '../../types/database';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { Card } from '../../components/ui/Card';
import { PageTransition } from '../../components/ui/PageTransition';

function getDashboardRoute(role?: UserRole): string {
  switch (role) {
    case 'admin':
      return '/admin';
    case 'staff':
      return '/staff';
    default:
      return '/student';
  }
}

export function UnauthorizedPage() {
  const { user, profile } = useAuth();
  const location = useLocation();
  const stateMessage = (location.state as { message?: string } | null)?.message;

  const dashboardRoute = getDashboardRoute(profile?.role);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 dark:bg-[#061020]">
      <Navbar />
      <main className="campus-grid-bg flex flex-1 items-center justify-center px-4 py-12 sm:px-6 lg:px-8">
        <PageTransition className="w-full max-w-md">
          <Card padding="lg" className="text-center shadow-lg">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400">
              <ShieldAlert className="h-7 w-7" aria-hidden="true" />
            </div>

            <span className="inline-flex items-center rounded-full bg-rose-100 px-3 py-0.5 text-xs font-semibold text-rose-700 dark:bg-rose-950/70 dark:text-rose-300">
              403 • Unauthorized
            </span>

            <h1 className="font-display mt-3 text-2xl font-bold text-[#0A192F] dark:text-white">
              Access Restricted
            </h1>

            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              {stateMessage ??
                'You do not have the required permissions to view this page. Please return to your authorized portal.'}
            </p>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
              {user ? (
                <Link
                  to={dashboardRoute}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0A192F] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#112240] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB]"
                >
                  <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                  Go to My Dashboard
                </Link>
              ) : (
                <Link
                  to="/login"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0A192F] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#112240] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB]"
                >
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                  Sign In
                </Link>
              )}

              <Link
                to="/"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-[#0A192F] transition-colors hover:bg-slate-50 dark:border-[#1E3A5F] dark:bg-[#112240] dark:text-slate-100 dark:hover:bg-[#1E3A5F]"
              >
                <Home className="h-4 w-4" aria-hidden="true" />
                Go Home
              </Link>
            </div>
          </Card>
        </PageTransition>
      </main>
      <Footer />
    </div>
  );
}

export default UnauthorizedPage;
