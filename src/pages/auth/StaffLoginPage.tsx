import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertTriangle, BadgeCheck, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { isSupabaseConfigured } from '../../lib/supabase';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { PageTransition } from '../../components/ui/PageTransition';

export function StaffLoginPage() {
  const { signIn, signOut } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMsg('Please enter a valid staff email address.');
      return;
    }
    if (!password) {
      setErrorMsg('Please enter your password.');
      return;
    }

    if (!isSupabaseConfigured) {
      setErrorMsg('Supabase is not configured. Please configure your .env file first.');
      return;
    }

    setSubmitting(true);
    try {
      const { profile, error } = await signIn(trimmedEmail, password);

      if (error) {
        setErrorMsg(error.message || 'Authentication failed.');
        toast.error(error.message || 'Authentication failed.');
        return;
      }

      if (profile?.is_active === false) {
        await signOut();
        const msg = 'This staff account has been deactivated.';
        setErrorMsg(msg);
        toast.error(msg);
        return;
      }

      if (profile?.role !== 'staff' && profile?.role !== 'admin') {
        await signOut();
        const msg =
          'Unauthorized: This portal is restricted to campus staff and security personnel.';
        setErrorMsg(msg);
        toast.error('Access denied. Staff or administrator role required.');
        return;
      }

      toast.success('Staff Desk session verified.');
      navigate('/staff', { replace: true });
    } catch {
      setErrorMsg('An unexpected error occurred. Please try again.');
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
                  Configure <code className="rounded bg-amber-100 px-1 py-0.5 dark:bg-amber-900/60">VITE_SUPABASE_URL</code> and{' '}
                  <code className="rounded bg-amber-100 px-1 py-0.5 dark:bg-amber-900/60">VITE_SUPABASE_ANON_KEY</code> in{' '}
                  <code className="rounded bg-amber-100 px-1 py-0.5 dark:bg-amber-900/60">.env</code>.
                </p>
              </div>
            </div>
          )}

          <Card padding="lg" className="shadow-lg">
            <div className="mb-6 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0A192F] text-[#60A5FA] dark:bg-[#1E3A5F]">
                <BadgeCheck className="h-6 w-6" aria-hidden="true" />
              </div>
              <span className="inline-flex items-center rounded-full bg-[#DBEAFE] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-[#0A192F] dark:bg-[#1E3A5F] dark:text-[#60A5FA]">
                Campus Operations Desk
              </span>
              <h1 className="font-display mt-2 text-2xl font-bold text-[#0A192F] dark:text-white">
                Staff &amp; Security Login
              </h1>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Sign in to manage custody intake, item verification, and handovers.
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
                  htmlFor="staff-email"
                  className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
                >
                  Staff Email
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="staff-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="security.desk@campus.edu"
                    className="h-11 w-full rounded-xl border border-slate-300 bg-white pr-3.5 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#3B82F6] focus:outline-none focus:ring-2 focus:ring-[#3B82F6]/20 dark:border-[#1E3A5F] dark:bg-[#0A192F] dark:text-white dark:placeholder:text-slate-500"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="staff-password"
                  className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="staff-password"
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
                Sign In to Staff Desk
              </Button>
            </form>

            <div className="mt-6 flex items-center justify-between border-t border-slate-200 pt-5 text-xs text-slate-500 dark:border-[#1E3A5F] dark:text-slate-400">
              <Link
                to="/login"
                className="transition-colors hover:text-[#0A192F] dark:hover:text-white"
              >
                &larr; Student Portal
              </Link>
              <Link
                to="/admin/login"
                className="transition-colors hover:text-[#0A192F] dark:hover:text-white"
              >
                Admin Console &rarr;
              </Link>
            </div>
          </Card>
        </PageTransition>
      </main>
      <Footer />
    </div>
  );
}

export default StaffLoginPage;
