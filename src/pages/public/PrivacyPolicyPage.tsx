import { EyeOff, FileCheck2, Lock, Server, ShieldCheck } from 'lucide-react';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { PageTransition } from '../../components/ui/PageTransition';
import { Card } from '../../components/ui/Card';

const POLICY_SECTIONS = [
  {
    icon: Lock,
    title: '1. Row Level Security (RLS) & Access Isolation',
    content:
      'All database records in Find It Campus are governed by PostgreSQL Row Level Security (RLS). Students can read public, approved item summaries and manage only their own submitted reports and claims. Only authenticated Campus Administrators and Security Staff can access verification queues and custody records.',
  },
  {
    icon: EyeOff,
    title: '2. Protection of Hidden Identifying Details',
    content:
      'When submitting a found item or filing a lost report, private verification attributes—such as device serial numbers, lock-screen descriptions, engraved initials, or contents inside a bag—are isolated from public browse views. These details are used exclusively by Administrators to validate ownership claims.',
  },
  {
    icon: FileCheck2,
    title: '3. Student IDs & Physical Handover Verification',
    content:
      'Campus ID numbers and student contact details are never displayed on public item cards. During physical pickup at the Security Desk, staff verify your physical campus photo ID and log a timestamped handover record solely for chain-of-custody accountability.',
  },
  {
    icon: Server,
    title: '4. Uploaded Photos & Storage Safeguards',
    content:
      'Item photos uploaded to campus storage are reviewed during moderation. Images containing visible student ID barcodes, credit card numbers, or sensitive personal documents are restricted from public display and visible only to authorized staff.',
  },
];

export function PrivacyPolicyPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] dark:bg-[#0A192F]">
      <Navbar />

      <PageTransition className="flex-1">
        <section className="campus-hero-gradient border-b border-slate-200/80 dark:border-[#1E3A5F]">
          <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#3B82F6]/25 bg-[#DBEAFE]/60 px-3.5 py-1 text-xs font-semibold text-[#0A192F] dark:border-[#60A5FA]/30 dark:bg-[#112240] dark:text-[#60A5FA]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#3B82F6] dark:text-[#60A5FA]" />
              <span>Data Governance &amp; Privacy</span>
            </div>
            <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-[#0A192F] sm:text-4xl dark:text-white">
              Privacy Policy
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-300">
              How Find It Campus safeguards student identities, item photographs, and private
              ownership verification details across every stage of recovery.
            </p>
          </div>
        </section>

        <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="space-y-6">
            {POLICY_SECTIONS.map((section) => {
              const Icon = section.icon;
              return (
                <Card key={section.title}>
                  <div className="flex items-start gap-4">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#DBEAFE] text-[#0A192F] dark:bg-[#1E3A5F] dark:text-[#60A5FA]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="font-display text-lg font-bold text-[#0A192F] dark:text-white">
                        {section.title}
                      </h2>
                      <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                        {section.content}
                      </p>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>

          <Card className="mt-8 bg-slate-50 dark:bg-[#112240]/80">
            <h2 className="font-display text-base font-bold text-[#0A192F] dark:text-white">
              Data Retention &amp; Inquiries
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Closed reports and handover audit records are retained in accordance with campus
              operational compliance schedules. To request correction or removal of personal
              information from an inactive report, contact{' '}
              <span className="font-semibold text-[#3B82F6] dark:text-[#60A5FA]">
                support@finditcampus.edu
              </span>
              .
            </p>
          </Card>
        </section>
      </PageTransition>

      <Footer />
    </div>
  );
}
