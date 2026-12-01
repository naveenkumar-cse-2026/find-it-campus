import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  Database,
  EyeOff,
  Layers,
  Lock,
  ShieldCheck,
  Target,
  Zap,
} from 'lucide-react';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { PageTransition } from '../../components/ui/PageTransition';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';

const PROBLEMS_SOLVED = [
  {
    title: 'Fragmented Notice Boards & Chat Groups',
    description:
      'Lost items used to be scattered across dozens of WhatsApp groups, bulletin boards, and departmental desks with no central search.',
  },
  {
    title: 'Unverified Ownership Claims',
    description:
      'Posting full item photos and serial details publicly invites fraudulent claims. Find It Campus isolates hidden identifying marks for verification.',
  },
  {
    title: 'Zero Custody Audit Trail',
    description:
      'Paper logbooks cannot track who received an item, when it was verified, or which campus office holds physical custody.',
  },
];

const ARCHITECTURE_PRINCIPLES = [
  {
    icon: Lock,
    title: 'PostgreSQL Row Level Security',
    description:
      'Every table enforces strict RLS policies so students can only access their own private reports, while staff and admins operate within scoped permissions.',
  },
  {
    icon: EyeOff,
    title: 'Zero-Leak Verification Fields',
    description:
      'Hidden identifying marks (engraving, wallpaper, serial suffix) are stored separately from public summaries and only surfaced during claim review.',
  },
  {
    icon: Database,
    title: 'Immutable Handover Logging',
    description:
      'Physical releases at campus security desks create timestamped handover records tied to the verifying staff member and claimant campus ID.',
  },
  {
    icon: Layers,
    title: 'Unified Multi-Role Operations',
    description:
      'One shared source of truth connects Student self-service, Admin moderation, and Staff physical custody without duplicate data entry.',
  },
];

export function AboutPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] dark:bg-[#0A192F]">
      <Navbar />

      <PageTransition className="flex-1">
        {/* Header */}
        <section className="campus-hero-gradient border-b border-slate-200/80 dark:border-[#1E3A5F]">
          <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#3B82F6]/25 bg-[#DBEAFE]/60 px-3.5 py-1 text-xs font-semibold text-[#0A192F] dark:border-[#60A5FA]/30 dark:bg-[#112240] dark:text-[#60A5FA]">
              <Building2 className="h-3.5 w-3.5 text-[#3B82F6] dark:text-[#60A5FA]" />
              <span>About Find It Campus</span>
            </div>
            <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-[#0A192F] sm:text-4xl lg:text-5xl dark:text-white">
              Modernizing Campus Lost &amp; Found Operations
            </h1>
            <p className="mt-4 max-w-3xl text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
              Find It Campus is a centralized campus operations platform built around one mission:
              making sure every misplaced laptop, ID card, lab notebook, or personal belonging finds
              its rightful owner safely and transparently.
            </p>
          </div>
        </section>

        {/* Mission & Problem Solved */}
        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-5">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0A192F] text-white dark:bg-[#3B82F6]">
                <Target className="h-6 w-6" />
              </div>
              <h2 className="mt-5 font-display text-2xl font-bold text-[#0A192F] dark:text-white">
                Our Mission
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-300">
                Universities and colleges lose thousands of hours each semester to manual lost-item
                inquiries. We replace guesswork with structured intake, automated matching, and
                verified campus desk handovers.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link to="/how-it-works">
                  <Button variant="primary" rightIcon={<ArrowRight className="h-4 w-4" />}>
                    See How It Works
                  </Button>
                </Link>
                <Link to="/contact">
                  <Button variant="outline">Contact Campus Desk</Button>
                </Link>
              </div>
            </div>

            <div className="grid gap-4 lg:col-span-7">
              {PROBLEMS_SOLVED.map((item, idx) => (
                <Card key={item.title} className="flex items-start gap-4">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#DBEAFE] font-display text-sm font-bold text-[#0A192F] dark:bg-[#1E3A5F] dark:text-[#60A5FA]">
                    0{idx + 1}
                  </div>
                  <div>
                    <h3 className="font-display text-base font-bold text-[#0A192F] dark:text-white">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                      {item.description}
                    </p>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Architecture & Security Principles */}
        <section className="border-t border-slate-200/80 bg-white py-14 sm:py-20 dark:border-[#1E3A5F] dark:bg-[#112240]/50">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#3B82F6] dark:text-[#60A5FA]">
                <ShieldCheck className="h-4 w-4" />
                Architecture &amp; Security
              </span>
              <h2 className="mt-2 font-display text-2xl font-bold text-[#0A192F] sm:text-3xl dark:text-white">
                Engineered for Campus-Scale Trust
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-300">
                Every workflow is backed by role-based access control, encrypted transport, and
                explicit verification checkpoints.
              </p>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-2">
              {ARCHITECTURE_PRINCIPLES.map((principle) => {
                const Icon = principle.icon;
                return (
                  <Card key={principle.title} hover3d>
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#DBEAFE] text-[#0A192F] dark:bg-[#1E3A5F] dark:text-[#60A5FA]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-4 font-display text-lg font-bold text-[#0A192F] dark:text-white">
                      {principle.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                      {principle.description}
                    </p>
                  </Card>
                );
              })}
            </div>

            <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#3B82F6]/20 bg-[#DBEAFE]/40 p-6 sm:flex-row sm:items-center dark:border-[#60A5FA]/25 dark:bg-[#1E3A5F]/40">
              <div className="flex items-center gap-3">
                <Zap className="h-5 w-5 shrink-0 text-[#3B82F6] dark:text-[#60A5FA]" />
                <p className="text-sm font-medium text-[#0A192F] dark:text-slate-200">
                  Want to review our data protection commitments in detail?
                </p>
              </div>
              <Link to="/privacy">
                <Button variant="primary" size="sm">
                  View Privacy Policy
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
