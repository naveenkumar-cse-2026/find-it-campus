import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, KeyRound, Mail } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { isSupabaseConfigured } from '../../lib/supabase';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { PageTransition } from '../../components/ui/PageTransition';

export function ForgotPasswordPage() {
  const { resetPasswordForEmail } = useAuth();
  const { toast } = useToast();

  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg(null);

    const trimmed = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setErrorMsg('Please enter a valid campus email address.');
      return;
    }

    if (!isSupabaseConfigured) {
      setErrorMsg('Supabase is not configured.');
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await resetPasswordForEmail(trimmed);
      if (error) {
        setErrorMsg(error.message || 'Unable to send password reset email.');
        toast.error(error.message || 'Password reset request failed.');
        return;
      }

      setSent(true);
      toast.success('Password reset link sent! Check your email inbox.');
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
          <Card padding="lg" className="shadow-xl">
            <div className="mb-6 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#DBEAFE] text-[#0A192F] dark:bg-[#1E3A5F] dark:text-[#60A5FA]">
                <KeyRound className="h-6 w-6" aria-hidden="true" />
              </div>
              <h1 className="font-display text-2xl font-bold text-[#0A192F] dark:text-white">
                Reset Your Password
              </h1>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Enter your registered campus email and we&apos;ll send a secure reset link.
              </p>
            </div>

            {sent ? (
              <div
                role="status"
                className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 dark:border-emerald-800/50 dark:bg-emerald-950/40 dark:text-emerald-200"
              >
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
                  <div>
                    <p className="font-semibold">Reset link sent</p>
                    <p className="mt-1">
                      If an account exists for <span className="font-medium">{email.trim()}</span>,
                      you will receive a password reset email shortly.
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                {errorMsg && (
                  <div
                    role="alert"
                    className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
                  >
                    {errorMsg}
                  </div>
                )}

                <div>
                  <label
                    htmlFor="reset-email"
                    className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
                  >
                    Campus Email
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="reset-email"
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

                <Button type="submit" fullWidth size="lg" loading={submitting}>
                  Send Reset Link
                </Button>
              </form>
            )}

            <div className="mt-6 text-center">
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#3B82F6] hover:underline"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Back to Sign In
              </Link>
            </div>
          </Card>
        </PageTransition>
      </main>
      <Footer />
    </div>
  );
}
