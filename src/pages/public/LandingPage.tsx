import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  EyeOff,
  FileSearch,
  Lock,
  PackageCheck,
  Search,
  Shield,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
} from 'lucide-react';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { PageTransition } from '../../components/ui/PageTransition';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Skeleton } from '../../components/ui/Skeleton';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';

interface LiveStats {
  lostCount: number;
  foundCount: number;
  handoverCount: number;
}

const WORKFLOW_STEPS = [
  {
    id: 'report',
    step: '01',
    title: 'Report Item',
    status: 'Pending',
    actor: 'Student / Finder',
    summary: 'Submit item details, campus zone, and optional photo. Hidden identifying marks stay private.',
    detail: 'Report #FC-2041 logged at Science Library • Private serial/mark encrypted from public view.',
    icon: FileSearch,
  },
  {
    id: 'match',
    step: '02',
    title: 'Smart Match',
    status: 'Matched',
    actor: 'Matching Engine',
    summary: 'Cross-references category, building, date window, and keywords between lost and found logs.',
    detail: '94% confidence match detected between Lost Report #FC-2041 and Found Intake #FN-0892.',
    icon: Sparkles,
  },
  {
    id: 'verify',
    step: '03',
    title: 'Admin Verify',
    status: 'Approved',
    actor: 'Campus Admin',
    summary: 'Administrators review ownership claims against hidden identifying details before approving.',
    detail: 'Claimant answered hidden verification prompt • Approved for Security Desk release.',
    icon: ClipboardCheck,
  },
  {
    id: 'handover',
    step: '04',
    title: 'Staff Handover',
    status: 'Returned',
    actor: 'Campus Security',
    summary: 'Physical campus ID check at the Lost & Found desk with timestamped handover receipt.',
    detail: 'Campus ID verified at Student Union Desk • Item marked Returned & archived.',
    icon: PackageCheck,
  },
];

const ROLE_PORTALS = [
  {
    role: 'Student Portal',
    description:
      'Report lost or found belongings, track claim verification status in real time, and receive match alerts.',
    to: '/login',
    cta: 'Student Login',
    badge: 'Self-Service',
    icon: Users,
    highlights: [
      'Submit lost & found reports in under 60 seconds',
      'Prove ownership with private verification details',
      'Track live status from Pending to Returned',
    ],
  },
  {
    role: 'Admin Console',
    description:
      'Moderate incoming reports, review ownership claims against private item notes, and oversee campus recovery KPIs.',
    to: '/admin/login',
    cta: 'Admin Login',
    badge: 'Moderation & Audit',
    icon: Shield,
    highlights: [
      'Approve, match, or reject reports with audit trail',
      'Inspect hidden identifying marks during claim review',
      'Export PDF & Excel operational compliance reports',
    ],
  },
  {
    role: 'Staff & Security Desk',
    description:
      'Manage physical intake custody, verify student IDs at pickup, and record tamper-evident handover completions.',
    to: '/staff/login',
    cta: 'Staff Login',
    badge: 'Physical Custody',
    icon: UserCheck,
    highlights: [
      'Log walk-in found items directly into custody',
      'Verify approved claims against campus photo ID',
      'Record digital handover sign-offs and storage bins',
    ],
  },
];

const SECURITY_PILLARS = [
  {
    icon: Lock,
    title: 'Row Level Security (RLS)',
    description:
      'Database-enforced access policies ensure students only view their own claims and private contact details.',
  },
  {
    icon: EyeOff,
    title: 'Hidden Identifying Details',
    description:
      'Serial numbers, lock-screen descriptions, and unique marks are masked from public listings to prevent false claims.',
  },
  {
    icon: ShieldCheck,
    title: 'ID-Verified Physical Handover',
    description:
      'No item leaves campus custody without admin claim approval and in-person campus ID verification by staff.',
  },
];

export function LandingPage() {
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [stats, setStats] = useState<LiveStats>({
    lostCount: 0,
    foundCount: 0,
    handoverCount: 0,
  });
  const [statsLoading, setStatsLoading] = useState(isSupabaseConfigured);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      return;
    }

    let cancelled = false;

    async function fetchLiveStats() {
      try {
        const [lostRes, foundRes, handoverRes] = await Promise.allSettled([
          supabase.from('lost_items').select('*', { count: 'exact', head: true }),
          supabase.from('found_items').select('*', { count: 'exact', head: true }),
          supabase.from('handover_records').select('*', { count: 'exact', head: true }),
        ]);

        if (cancelled) return;

        setStats({
          lostCount:
            lostRes.status === 'fulfilled' && typeof lostRes.value.count === 'number'
              ? lostRes.value.count
              : 0,
          foundCount:
            foundRes.status === 'fulfilled' && typeof foundRes.value.count === 'number'
              ? foundRes.value.count
              : 0,
          handoverCount:
            handoverRes.status === 'fulfilled' && typeof handoverRes.value.count === 'number'
              ? handoverRes.value.count
              : 0,
        });
      } finally {
        if (!cancelled) {
          setStatsLoading(false);
        }
      }
    }

    fetchLiveStats();
    return () => {
      cancelled = true;
    };
  }, []);

  const activeStep = WORKFLOW_STEPS[activeStepIndex];
  const ActiveStepIcon = activeStep.icon;

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] dark:bg-[#0A192F]">
      <Navbar />

      <PageTransition className="flex-1">
        {/* Hero Section */}
        <section className="campus-hero-gradient campus-grid-bg relative overflow-hidden border-b border-slate-200/80 dark:border-[#1E3A5F]">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
            <div className="grid items-center gap-12 lg:grid-cols-12">
              {/* Hero Copy */}
              <div className="lg:col-span-7">
                <div className="inline-flex items-center gap-2 rounded-full border border-[#3B82F6]/25 bg-[#DBEAFE]/60 px-3.5 py-1.5 text-xs font-semibold text-[#0A192F] dark:border-[#60A5FA]/30 dark:bg-[#112240] dark:text-[#60A5FA]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#3B82F6] dark:text-[#60A5FA]" />
                  <span>Official Campus Recovery Infrastructure</span>
                </div>

                <h1 className="mt-5 font-display text-3xl font-extrabold tracking-tight text-[#0A192F] sm:text-5xl lg:text-[3.25rem] lg:leading-[1.1] dark:text-white">
                  One Campus. One Platform.{' '}
                  <span className="bg-gradient-to-r from-[#0A192F] via-[#1E3A5F] to-[#3B82F6] bg-clip-text text-transparent dark:from-[#60A5FA] dark:via-[#3B82F6] dark:to-[#DBEAFE]">
                    Every Lost Item Found.
                  </span>
                </h1>

                <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
                  Replace fragmented campus group chats and paper logbooks with a unified,
                  privacy-first lost and found operations system connecting students, campus
                  administrators, and security desks.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <Link to="/report/lost">
                    <Button
                      variant="primary"
                      size="lg"
                      rightIcon={<ArrowRight className="h-4 w-4" />}
                    >
                      Report Lost Item
                    </Button>
                  </Link>
                  <Link to="/report/found">
                    <Button variant="secondary" size="lg">
                      Report Found Item
                    </Button>
                  </Link>
                  <Link to="/browse/found">
                    <Button
                      variant="outline"
                      size="lg"
                      leftIcon={<Search className="h-4 w-4" />}
                    >
                      Browse Items
                    </Button>
                  </Link>
                </div>

                <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-[#3B82F6] dark:text-[#60A5FA]" />
                    Hidden ownership verification
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-[#3B82F6] dark:text-[#60A5FA]" />
                    Role-based security portals
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-[#3B82F6] dark:text-[#60A5FA]" />
                    Audited ID-verified handovers
                  </span>
                </div>
              </div>

              {/* Interactive Campus Recovery Workflow Preview Card */}
              <div className="lg:col-span-5">
                <Card className="relative overflow-hidden border-slate-200/90 bg-white/95 shadow-[var(--shadow-elevated)] backdrop-blur-md dark:border-[#1E3A5F] dark:bg-[#112240]/95">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-[#1E3A5F]">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#3B82F6] dark:text-[#60A5FA]">
                        Interactive Workflow Preview
                      </p>
                      <h2 className="font-display text-base font-bold text-[#0A192F] dark:text-white">
                        Chain-of-Custody Lifecycle
                      </h2>
                    </div>
                    <StatusBadge status={activeStep.status} />
                  </div>

                  {/* Step Selector Tabs */}
                  <div className="mt-4 grid grid-cols-4 gap-1.5 rounded-xl bg-slate-100 p-1 dark:bg-[#0A192F]">
                    {WORKFLOW_STEPS.map((step, index) => {
                      const isActive = index === activeStepIndex;
                      return (
                        <button
                          key={step.id}
                          type="button"
                          onClick={() => setActiveStepIndex(index)}
                          className={`rounded-lg px-2 py-2 text-center text-xs font-semibold transition-all ${
                            isActive
                              ? 'bg-white text-[#0A192F] shadow-sm dark:bg-[#1E3A5F] dark:text-white'
                              : 'text-slate-500 hover:text-[#0A192F] dark:text-slate-400 dark:hover:text-white'
                          }`}
                        >
                          <span className="block text-[10px] opacity-70">{step.step}</span>
                          <span className="truncate block">{step.title.split(' ')[0]}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Active Step Detail */}
                  <motion.div
                    key={activeStep.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2 }}
                    className="mt-5 rounded-xl border border-slate-200/80 bg-slate-50/80 p-4 dark:border-[#1E3A5F] dark:bg-[#0A192F]/70"
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0A192F] text-white dark:bg-[#3B82F6]">
                        <ActiveStepIcon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-display text-sm font-bold text-[#0A192F] dark:text-white">
                            {activeStep.title}
                          </h3>
                          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                            {activeStep.actor}
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                          {activeStep.summary}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 rounded-lg border border-[#3B82F6]/20 bg-[#DBEAFE]/40 px-3 py-2.5 text-xs font-medium text-[#0A192F] dark:border-[#60A5FA]/20 dark:bg-[#1E3A5F]/50 dark:text-slate-200">
                      {activeStep.detail}
                    </div>
                  </motion.div>

                  <div className="mt-4 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span>Click any stage to inspect operations</span>
                    <Link
                      to="/how-it-works"
                      className="inline-flex items-center gap-1 font-semibold text-[#3B82F6] hover:underline dark:text-[#60A5FA]"
                    >
                      Full Guide <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                </Card>
              </div>
            </div>
          </div>
        </section>

        {/* Live Stats Bar */}
        <section className="border-b border-slate-200/80 bg-white dark:border-[#1E3A5F] dark:bg-[#112240]">
          <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-3 sm:divide-x sm:divide-slate-200/80 dark:sm:divide-[#1E3A5F]">
              <div className="flex flex-col items-center text-center sm:px-6">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Lost Item Reports
                </span>
                {statsLoading ? (
                  <Skeleton className="mt-2 h-9 w-20" />
                ) : (
                  <span className="mt-1 font-display text-3xl font-extrabold text-[#0A192F] dark:text-white">
                    {stats.lostCount}
                  </span>
                )}
              </div>

              <div className="flex flex-col items-center text-center sm:px-6">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Found Items Logged
                </span>
                {statsLoading ? (
                  <Skeleton className="mt-2 h-9 w-20" />
                ) : (
                  <span className="mt-1 font-display text-3xl font-extrabold text-[#3B82F6] dark:text-[#60A5FA]">
                    {stats.foundCount}
                  </span>
                )}
              </div>

              <div className="flex flex-col items-center text-center sm:px-6">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Verified Handovers
                </span>
                {statsLoading ? (
                  <Skeleton className="mt-2 h-9 w-20" />
                ) : (
                  <span className="mt-1 font-display text-3xl font-extrabold text-emerald-600 dark:text-emerald-400">
                    {stats.handoverCount}
                  </span>
                )}
              </div>
            </div>

            {!isSupabaseConfigured && (
              <p className="mt-4 text-center text-xs text-slate-500 dark:text-slate-400">
                Database connection not configured yet — live counts will populate automatically once Supabase environment variables are set.
              </p>
            )}
          </div>
        </section>

        {/* 4-Step Visual Timeline */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#3B82F6] dark:text-[#60A5FA]">
              Structured Recovery Pipeline
            </span>
            <h2 className="mt-2 font-display text-2xl font-bold text-[#0A192F] sm:text-3xl dark:text-white">
              How Find It Campus Works
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-300">
              Every lost or found report follows a transparent four-stage workflow designed to
              protect ownership privacy while accelerating campus recovery.
            </p>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {WORKFLOW_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <Card key={item.id} hover3d className="relative flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#DBEAFE] text-[#0A192F] dark:bg-[#1E3A5F] dark:text-[#60A5FA]">
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="font-display text-2xl font-extrabold text-slate-200 dark:text-[#1E3A5F]">
                        {item.step}
                      </span>
                    </div>
                    <h3 className="mt-4 font-display text-base font-bold text-[#0A192F] dark:text-white">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                      {item.summary}
                    </p>
                  </div>
                  <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-[#1E3A5F]">
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {item.actor}
                    </span>
                    <StatusBadge status={item.status} size="sm" />
                  </div>
                </Card>
              );
            })}
          </div>
        </section>

        {/* Role Portals Showcase */}
        <section className="border-y border-slate-200/80 bg-white py-16 sm:py-20 dark:border-[#1E3A5F] dark:bg-[#112240]/60">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div className="max-w-2xl">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#3B82F6] dark:text-[#60A5FA]">
                  Dedicated Operational Consoles
                </span>
                <h2 className="mt-2 font-display text-2xl font-bold text-[#0A192F] sm:text-3xl dark:text-white">
                  Purpose-Built Portals for Every Campus Role
                </h2>
              </div>
              <Link to="/how-it-works">
                <Button variant="outline" size="sm" rightIcon={<ArrowRight className="h-4 w-4" />}>
                  Explore Role Workflows
                </Button>
              </Link>
            </div>

            <div className="mt-10 grid gap-6 lg:grid-cols-3">
              {ROLE_PORTALS.map((portal) => {
                const Icon = portal.icon;
                return (
                  <Card key={portal.role} hover3d className="flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0A192F] text-white dark:bg-[#3B82F6]">
                          <Icon className="h-5 w-5" />
                        </div>
                        <span className="rounded-full bg-[#DBEAFE]/70 px-3 py-1 text-xs font-semibold text-[#0A192F] dark:bg-[#1E3A5F] dark:text-[#60A5FA]">
                          {portal.badge}
                        </span>
                      </div>

                      <h3 className="mt-5 font-display text-lg font-bold text-[#0A192F] dark:text-white">
                        {portal.role}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                        {portal.description}
                      </p>

                      <ul className="mt-5 space-y-2.5">
                        {portal.highlights.map((point) => (
                          <li
                            key={point}
                            className="flex items-start gap-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300"
                          >
                            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#3B82F6] dark:text-[#60A5FA]" />
                            <span>{point}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-6 pt-4 border-t border-slate-100 dark:border-[#1E3A5F]">
                      <Link to={portal.to}>
                        <Button
                          variant="primary"
                          fullWidth
                          rightIcon={<ArrowRight className="h-4 w-4" />}
                        >
                          {portal.cta}
                        </Button>
                      </Link>
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* Security & Privacy Highlights */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="overflow-hidden rounded-3xl bg-gradient-to-br from-[#0A192F] via-[#112240] to-[#1E3A5F] p-8 text-white shadow-[var(--shadow-elevated)] sm:p-12">
            <div className="max-w-2xl">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#60A5FA]">
                Trust &amp; Governance
              </span>
              <h2 className="mt-2 font-display text-2xl font-bold sm:text-3xl">
                Built for Campus Privacy and Tamper-Evident Custody
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
                Find It Campus protects sensitive student information from public exposure while
                giving security staff the verification tools they need.
              </p>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {SECURITY_PILLARS.map((pillar) => {
                const Icon = pillar.icon;
                return (
                  <div
                    key={pillar.title}
                    className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#3B82F6]/20 text-[#60A5FA]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-4 font-display text-base font-bold text-white">
                      {pillar.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-300">
                      {pillar.description}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6">
              <p className="text-xs text-slate-300">
                Learn how student IDs, photos, and hidden item details are protected.
              </p>
              <Link to="/privacy">
                <Button variant="secondary" size="sm" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                  Read Privacy Policy
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </PageTransition>

      <Footer />
    </div>
  );
}
