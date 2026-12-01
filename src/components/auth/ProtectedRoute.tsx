import type { ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Loader2, LogOut, ShieldAlert } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import type { UserRole } from '../../types/database';

export interface ProtectedRouteProps {
  allowedRoles?: UserRole[];
  redirectTo?: string;
  children?: ReactNode;
}

const ROLE_DASHBOARD_MAP: Record<UserRole, string> = {
  student: '/student',
  staff: '/staff',
  admin: '/admin',
};

function getRoleRedirectPath(role?: UserRole): string {
  if (!role) return '/unauthorized';
  return ROLE_DASHBOARD_MAP[role] ?? '/unauthorized';
}

export function ProtectedRoute({
  allowedRoles,
  redirectTo = '/login',
  children,
}: ProtectedRouteProps) {
  const { user, profile, loading, signOut } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div
        className="flex min-h-screen items-center justify-center bg-slate-50 px-4"
        role="status"
        aria-live="polite"
        aria-label="Loading authentication"
      >
        <div className="flex flex-col items-center gap-3 text-slate-600">
          <Loader2 className="h-8 w-8 animate-spin text-indigo-600" aria-hidden="true" />
          <p className="text-sm font-medium">Verifying your session...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <Navigate
        to={redirectTo}
        state={{ from: location }}
        replace
      />
    );
  }

  if (profile?.is_active === false) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div
          className="w-full max-w-md rounded-2xl border border-red-200 bg-white p-8 text-center shadow-sm"
          role="alert"
        >
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="text-xl font-semibold text-slate-900">
            Account Suspended
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Your FindIt Campus account has been deactivated. Please contact
            campus administration if you believe this is a mistake.
          </p>
          <button
            type="button"
            onClick={() => {
              void signOut();
            }}
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-500 focus:ring-offset-2"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  if (allowedRoles && allowedRoles.length > 0) {
    const role = profile?.role;
    if (!role || !allowedRoles.includes(role)) {
      const target = getRoleRedirectPath(role);
      return (
        <Navigate
          to={target}
          state={{
            from: location,
            message: 'You do not have permission to access that page.',
          }}
          replace
        />
      );
    }
  }

  return children ? <>{children}</> : <Outlet />;
}

export default ProtectedRoute;
