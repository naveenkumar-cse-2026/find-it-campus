import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  PackageCheck,
  Search,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  fetchMyClaims,
  type ItemClaimWithDetails,
} from '../../services/claimsService';
import type { ClaimStatus } from '../../types/database';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { Card } from '../../components/ui/Card';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Skeleton } from '../../components/ui/Skeleton';
import { EmptyState } from '../../components/ui/EmptyState';
import { ErrorState } from '../../components/ui/ErrorState';
import { STUDENT_NAV_ITEMS } from '../student/StudentDashboardPage';

const TIMELINE_STEPS = ['Submitted', 'Under Review', 'Decision', 'Handover'] as const;

function getStepIndex(status: ClaimStatus): number {
  switch (status) {
    case 'Pending':
      return 0;
    case 'Under Review':
      return 1;
    case 'Approved':
    case 'Rejected':
      return 2;
    case 'Completed':
      return 3;
    default:
      return 0;
  }
}

export function ClaimManagementPage() {
  const { user, profile } = useAuth();
  const [claims, setClaims] = useState<ItemClaimWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadClaims = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchMyClaims(user.id);
      setClaims(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load your claims.'
      );
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void loadClaims();
  }, [loadClaims]);

  return (
    <DashboardLayout
      title="My Ownership Claims"
      subtitle="Track verification progress, administrator review notes, and pickup readiness."
      roleLabel={
        profile?.role
          ? `${profile.role.charAt(0).toUpperCase() + profile.role.slice(1)} Portal`
          : 'Student Portal'
      }
      navItems={STUDENT_NAV_ITEMS}
      actions={
        <Link
          to="/browse/found"
          className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#0A192F] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#112240] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB]"
        >
          <Search className="h-3.5 w-3.5" />
          Browse Found Items
        </Link>
      }
    >
      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-44 w-full rounded-2xl" />
          <Skeleton className="h-44 w-full rounded-2xl" />
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadClaims()} />
      ) : claims.length === 0 ? (
        <EmptyState
          icon={<ClipboardCheck className="h-6 w-6" />}
          title="No ownership claims submitted yet"
          description="Browse the Found Items gallery and submit a claim with identifying proof when you spot your item."
          action={
            <Link
              to="/browse/found"
              className="inline-flex items-center gap-2 rounded-xl bg-[#0A192F] px-4 py-2.5 text-sm font-medium text-white dark:bg-[#3B82F6]"
            >
              Browse Found Items
            </Link>
          }
        />
      ) : (
        <div className="space-y-5">
          {claims.map((claim) => {
            const activeStep = getStepIndex(claim.status);
            const isRejected = claim.status === 'Rejected';

            return (
              <Card key={claim.id} padding="lg">
                <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-4 sm:flex-row sm:items-center dark:border-[#1E3A5F]">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-sm font-bold text-[#0A192F] dark:text-[#60A5FA]">
                        {claim.claim_code}
                      </span>
                      <StatusBadge status={claim.status} size="sm" />
                    </div>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      Submitted on{' '}
                      {new Date(claim.created_at).toLocaleDateString(undefined, {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </p>
                  </div>

                  {claim.found_item && (
                    <Link
                      to={`/items/found/${claim.found_item.id}`}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#3B82F6] hover:underline dark:text-[#60A5FA]"
                    >
                      View Found Item ({claim.found_item.report_code})
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  )}
                </div>

                {/* Found Item Summary + Proof */}
                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  <div className="flex items-start gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-[#1E3A5F] dark:bg-[#0A192F]/50">
                    <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-white dark:bg-[#112240]">
                      {claim.found_item?.photo_urls &&
                      claim.found_item.photo_urls.length > 0 ? (
                        <img
                          src={claim.found_item.photo_urls[0]}
                          alt={claim.found_item.item_name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-slate-400">
                          <PackageCheck className="h-5 w-5" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        Found Item
                      </p>
                      <p className="truncate font-semibold text-[#0A192F] dark:text-white">
                        {claim.found_item?.item_name ?? 'Campus Found Item'}
                      </p>
                      {claim.lost_item && (
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                          Linked Lost Report:{' '}
                          <span className="font-mono font-medium">
                            {claim.lost_item.report_code}
                          </span>
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200/80 bg-white p-3.5 dark:border-[#1E3A5F] dark:bg-[#0A192F]/30">
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Your Identifying Proof
                    </p>
                    <p className="mt-1 text-sm text-slate-700 dark:text-slate-200">
                      {claim.identifying_proof}
                    </p>
                    {claim.review_notes && (
                      <div className="mt-2.5 border-t border-slate-100 pt-2 text-xs text-slate-600 dark:border-[#1E3A5F] dark:text-slate-300">
                        <span className="font-semibold">Reviewer Note: </span>
                        {claim.review_notes}
                      </div>
                    )}
                  </div>
                </div>

                {/* Status Timeline */}
                <div className="mt-5 pt-2">
                  <div className="grid grid-cols-4 gap-2">
                    {TIMELINE_STEPS.map((label, idx) => {
                      const reached = idx <= activeStep;
                      const stepFailed = isRejected && idx === 2;
                      return (
                        <div key={label} className="flex flex-col items-center text-center">
                          <div
                            className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold ${
                              stepFailed
                                ? 'bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400'
                                : reached
                                  ? 'bg-[#3B82F6] text-white'
                                  : 'bg-slate-200 text-slate-500 dark:bg-[#1E3A5F] dark:text-slate-400'
                            }`}
                          >
                            {stepFailed ? (
                              <XCircle className="h-4 w-4" />
                            ) : reached ? (
                              <CheckCircle2 className="h-4 w-4" />
                            ) : (
                              <Clock className="h-3.5 w-3.5" />
                            )}
                          </div>
                          <span
                            className={`mt-1.5 text-[11px] font-medium ${
                              stepFailed
                                ? 'text-rose-600 dark:text-rose-400'
                                : reached
                                  ? 'text-[#0A192F] dark:text-white'
                                  : 'text-slate-400 dark:text-slate-500'
                            }`}
                          >
                            {idx === 2 && isRejected ? 'Rejected' : label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </DashboardLayout>
  );
}

export default ClaimManagementPage;
