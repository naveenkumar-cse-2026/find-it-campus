import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertTriangle, Eye, EyeOff, Lock, Mail, Shield, UserCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { isSupabaseConfigured } from '../../lib/supabase';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { PageTransition } from '../../components/ui/PageTransition';

interface LocationState {
  from?: { pathname?: string };
  message?: string;
}

export function StudentLoginPage() {
  const { signIn, signOut } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const locationState = (location.state as LocationState | null) ?? null;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(
    locationState?.message ?? null
  );

  const validate = (): string | null => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      return 'Please enter your campus email address.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      return 'Please enter a valid email address.';
    }
    if (!password) {
      return 'Please enter your password.';
    }
    return null;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg(null);

    const validationError = validate();
    if (validationError) {
      setErrorMsg(validationError);
      return;
    }

    if (!isSupabaseConfigured) {
      setErrorMsg('Supabase is not configured. Please set up your .env file first.');
      return;
    }

    setSubmitting(true);
    try {
      const { profile, error } = await signIn(email.trim(), password);

      if (error) {
        setErrorMsg(error.message || 'Invalid email or password.');
        toast.error(error.message || 'Sign in failed.');
        return;
      }

      if (profile?.is_active === false) {
        await signOut();
        const msg = 'Your account has been suspended. Please contact campus administration.';
        setErrorMsg(msg);
        toast.error(msg);
        return;
      }

      if (profile?.role === 'admin') {
        toast.info('Signed in as Administrator. Redirecting to Admin Console.');
        navigate('/admin', { replace: true });
        return;
      }

      if (profile?.role === 'staff') {
        toast.info('Signed in as Campus Staff. Redirecting to Staff Desk.');
        navigate('/staff', { replace: true });
        return;
      }

      toast.success('Welcome back to Find It Campus!');
      const fromPath = locationState?.from?.pathname;
      const safeTarget =
        fromPath && fromPath !== '/login' && fromPath !== '/register'
          ? fromPath
          : '/student';
      navigate(safeTarget, { replace: true });
    } catch {
      setErrorMsg('An unexpected error occurred while signing in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 dark:bg-[#061020]">
      <Navbar />
      <main className="campus-grid-bg flex flex-1 items-center justify-center px-4 py-12 sm:px-6 lg:px-8">
        <PageTransition className="w-full max-w-md">
          {!isSupabaseConfigured && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-500/40 dark:bg-amber-950/50 dark:text-amber-200"
            >
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
              <div>
                <p className="font-semibold">Supabase Not Configured</p>
                <p className="mt-0.5 text-xs leading-relaxed">
                  Add <code className="rounded bg-amber-100 px-1 py-0.5 dark:bg-amber-900/60">VITE_SUPABASE_URL</code> and{' '}
                  <code className="rounded bg-amber-100 px-1 py-0.5 dark:bg-amber-900/60">VITE_SUPABASE_ANON_KEY</code> to your{' '}
                  <code className="rounded bg-amber-100 px-1 py-0.5 dark:bg-amber-900/60">.env</code> file to enable authentication.
                </p>
              </div>
            </div>
          )}

          <Card padding="lg" className="shadow-lg">
            <div className="mb-6 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#DBEAFE] text-[#0A192F] dark:bg-[#1E3A5F] dark:text-[#60A5FA]">
                <UserCheck className="h-6 w-6" aria-hidden="true" />
              </div>
              <h1 className="font-display text-2xl font-bold text-[#0A192F] dark:text-white">
                Student Portal Login
              </h1>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Sign in with your campus account to report or claim items.
              </p>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-300"
              >
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div>
                <label
                  htmlFor="student-email"
                  className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
                >
                  Campus Email
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="student-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@campus.edu"
                    className="h-11 w-full rounded-xl border border-slate-300 bg-white pr-3.5 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#3B82F6] focus:outline-none focus:ring-2 focus:ring-[#3B82F6]/20 dark:border-[#1E3A5F] dark:bg-[#0A192F] dark:text-white dark:placeholder:text-slate-500"
                  />
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="student-password"
                    className="block text-sm font-medium text-slate-700 dark:text-slate-200"
                  >
                    Password
                  </label>
                  <Link
                    to="/forgot-password"
                    className="text-xs font-medium text-[#3B82F6] hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>
                <div className="relative">
                  <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="student-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="h-11 w-full rounded-xl border border-slate-300 bg-white pr-10 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#3B82F6] focus:outline-none focus:ring-2 focus:ring-[#3B82F6]/20 dark:border-[#1E3A5F] dark:bg-[#0A192F] dark:text-white dark:placeholder:text-slate-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute top-1/2 right-3 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                fullWidth
                size="lg"
                loading={submitting}
                className="mt-2"
              >
                Sign In
              </Button>
            </form>

            <div className="mt-6 space-y-4 border-t border-slate-200 pt-5 text-center text-sm dark:border-[#1E3A5F]">
              <p className="text-slate-600 dark:text-slate-400">
                New to Find It Campus?{' '}
                <Link
                  to="/register"
                  className="font-semibold text-[#3B82F6] hover:underline dark:text-[#60A5FA]"
                >
                  Create Student Account
                </Link>
              </p>

              <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                <Link
                  to="/staff/login"
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 transition-colors hover:bg-slate-100 hover:text-[#0A192F] dark:hover:bg-[#1E3A5F] dark:hover:text-white"
                >
                  <Shield className="h-3.5 w-3.5" />
                  Staff Desk Login
                </Link>
                <span aria-hidden="true">•</span>
                <Link
                  to="/admin/login"
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 transition-colors hover:bg-slate-100 hover:text-[#0A192F] dark:hover:bg-[#1E3A5F] dark:hover:text-white"
                >
                  <Lock className="h-3.5 w-3.5" />
                  Admin Console
                </Link>
              </div>
            </div>
          </Card>
        </PageTransition>
      </main>
      <Footer />
    </div>
  );
}

export default StudentLoginPage;
