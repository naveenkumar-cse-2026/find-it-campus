import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  FilePlus2,
  PackageCheck,
  Search,
  Shield,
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

type RoleTab = 'student' | 'admin' | 'staff';

const ROLE_GUIDES: Record<
  RoleTab,
  {
    label: string;
    subtitle: string;
    portalLink: string;
    portalCta: string;
    steps: { title: string; description: string; status: string; icon: typeof FilePlus2 }[];
  }
> = {
  student: {
    label: 'Students & Finders',
    subtitle: 'Report misplaced belongings, log found items, and claim verified matches.',
    portalLink: '/login',
    portalCta: 'Open Student Portal',
    steps: [
      {
        title: '1. Submit a Lost or Found Report',
        description:
          'Provide the item category, campus building, approximate time, and public description. Add a private verification detail (like a serial number or sticker) that remains hidden.',
        status: 'Pending',
        icon: FilePlus2,
      },
      {
        title: '2. Review Smart Matches & Public Listings',
        description:
          'Browse approved found items or receive automatic match notifications when a newly logged item aligns with your lost report.',
        status: 'Matched',
        icon: Sparkles,
      },
      {
        title: '3. Submit an Ownership Claim',
        description:
          'Answer the verification prompt and describe the hidden identifying features to prove the item belongs to you.',
        status: 'Under Review',
        icon: Search,
      },
      {
        title: '4. Pick Up at Campus Security Desk',
        description:
          'Once an admin approves your claim, bring your campus ID to the designated Lost & Found desk to complete the physical handover.',
        status: 'Returned',
        icon: PackageCheck,
      },
    ],
  },
  admin: {
    label: 'Campus Administrators',
    subtitle: 'Moderate incoming reports, audit claims against hidden notes, and oversee analytics.',
    portalLink: '/admin/login',
    portalCta: 'Open Admin Console',
    steps: [
      {
        title: '1. Triage & Moderate Incoming Reports',
        description:
          'Review newly submitted lost and found reports for completeness, redacting any accidentally exposed personal data before publishing.',
        status: 'Approved',
        icon: ClipboardCheck,
      },
      {
        title: '2. Pair High-Confidence Matches',
        description:
          'Confirm system-suggested matches between lost and found records and notify the reporting student.',
        status: 'Matched',
        icon: Sparkles,
      },
      {
        title: '3. Verify Ownership Claims',
        description:
          'Compare the claimant’s private verification answer against the finder’s hidden identifying notes. Approve legitimate claims or reject mismatched ones.',
        status: 'Claimed',
        icon: Shield,
      },
      {
        title: '4. Audit & Export Compliance Reports',
        description:
          'Monitor recovery rates, category trends, and export PDF/Excel audit logs for campus leadership.',
        status: 'Closed',
        icon: CheckCircle2,
      },
    ],
  },
  staff: {
    label: 'Staff & Security Desk',
    subtitle: 'Manage physical intake bins, verify student IDs in person, and record handovers.',
    portalLink: '/staff/login',
    portalCta: 'Open Staff Desk',
    steps: [
      {
        title: '1. Log Walk-In Found Items',
        description:
          'When a student drops off an item at the Security or Student Union desk, log it directly into custody with a storage bin reference.',
        status: 'Approved',
        icon: FilePlus2,
      },
      {
        title: '2. View Approved Pickup Queue',
        description:
          'See all claims that have passed admin verification and are cleared for physical release to the owner.',
        status: 'Claimed',
        icon: UserCheck,
      },
      {
        title: '3. Verify Campus Photo ID',
        description:
          'Confirm the student’s physical campus ID matches the approved claimant profile before retrieving the item from custody.',
        status: 'Under Review',
        icon: Shield,
      },
      {
        title: '4. Record Timestamped Handover',
        description:
          'Complete the digital handover record, transitioning the item status to Returned and closing the custody loop.',
        status: 'Returned',
        icon: PackageCheck,
      },
    ],
  },
};

const ALL_STATUSES = [
  'Pending',
  'Under Review',
  'Approved',
  'Matched',
  'Claimed',
  'Rejected',
  'Returned',
  'Closed',
];

export function HowItWorksPage() {
  const [activeRole, setActiveRole] = useState<RoleTab>('student');
  const guide = ROLE_GUIDES[activeRole];

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] dark:bg-[#0A192F]">
      <Navbar />

      <PageTransition className="flex-1">
        {/* Header */}
        <section className="campus-hero-gradient border-b border-slate-200/80 dark:border-[#1E3A5F]">
          <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#3B82F6] dark:text-[#60A5FA]">
              Operational Playbook
            </span>
            <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#0A192F] sm:text-4xl lg:text-5xl dark:text-white">
              How Find It Campus Works
            </h1>
            <p className="mt-4 max-w-3xl text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
              Select a campus role below to explore the exact step-by-step workflow from initial
              report to ID-verified physical handover.
            </p>

            {/* Role Tabs */}
            <div className="mt-8 inline-flex flex-wrap gap-2 rounded-2xl border border-slate-200/80 bg-white p-1.5 shadow-sm dark:border-[#1E3A5F] dark:bg-[#112240]">
              {(
                [
                  { id: 'student', label: 'Student Guide', icon: Users },
                  { id: 'admin', label: 'Admin Guide', icon: Shield },
                  { id: 'staff', label: 'Staff / Security Guide', icon: UserCheck },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const isActive = activeRole === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveRole(tab.id)}
                    className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all ${
                      isActive
                        ? 'bg-[#0A192F] text-white shadow-sm dark:bg-[#3B82F6]'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-[#0A192F] dark:text-slate-300 dark:hover:bg-[#1E3A5F] dark:hover:text-white'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Active Role Steps */}
        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <motion.div
            key={activeRole}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22 }}
          >
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#0A192F] dark:text-white">
                  {guide.label}
                </h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{guide.subtitle}</p>
              </div>
              <Link to={guide.portalLink}>
                <Button variant="primary" rightIcon={<ArrowRight className="h-4 w-4" />}>
                  {guide.portalCta}
                </Button>
              </Link>
            </div>

            <div className="mt-8 grid gap-6 md:grid-cols-2">
              {guide.steps.map((step) => {
                const Icon = step.icon;
                return (
                  <Card key={step.title} hover3d className="flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#DBEAFE] text-[#0A192F] dark:bg-[#1E3A5F] dark:text-[#60A5FA]">
                          <Icon className="h-5 w-5" />
                        </div>
                        <StatusBadge status={step.status} />
                      </div>
                      <h3 className="mt-4 font-display text-lg font-bold text-[#0A192F] dark:text-white">
                        {step.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                        {step.description}
                      </p>
                    </div>
                  </Card>
                );
              })}
            </div>
          </motion.div>

          {/* Status Lifecycle Reference */}
          <Card className="mt-12">
            <h3 className="font-display text-lg font-bold text-[#0A192F] dark:text-white">
              Report &amp; Claim Status Reference
            </h3>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Every item report transitions through standardized operational statuses:
            </p>
            <div className="mt-4 flex flex-wrap gap-2.5">
              {ALL_STATUSES.map((status) => (
                <StatusBadge key={status} status={status} size="md" />
              ))}
            </div>
          </Card>
        </section>
      </PageTransition>

      <Footer />
    </div>
  );
}
