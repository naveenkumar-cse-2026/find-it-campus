import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  History,
  LayoutDashboard,
  MapPin,
  PackageCheck,
  PackageSearch,
  Search,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  fetchApprovedClaimsForHandover,
  fetchHandoverHistory,
  fetchStaffFoundItems,
  recordHandover,
  verifyPhysicalItem,
} from '../../services/staffService';
import { subscribeToDashboardUpdates } from '../../services/notificationsService';
import type {
  CampusLocation,
  Category,
  FoundItem,
  HandoverRecord,
  ItemClaim,
  LostItem,
  Profile,
} from '../../types/database';
import { DashboardLayout, type DashboardNavItem } from '../../components/layout/DashboardLayout';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { ErrorState } from '../../components/ui/ErrorState';
import { Modal } from '../../components/ui/Modal';
import { PageTransition } from '../../components/ui/PageTransition';
import { Skeleton } from '../../components/ui/Skeleton';
import { StatusBadge } from '../../components/ui/StatusBadge';

type StaffTab = 'verification' | 'handover' | 'history';

type StaffFoundItem = FoundItem & {
  category?: Category | null;
  location?: CampusLocation | null;
  reporter?: Pick<Profile, 'full_name' | 'email'> | null;
};

type ApprovedClaimForHandover = ItemClaim & {
  claimant?: Profile | null;
  found_item?: (FoundItem & {
    category?: Category | null;
    location?: CampusLocation | null;
  }) | null;
  lost_item?: Pick<LostItem, 'id' | 'report_code' | 'item_name'> | null;
};

type HandoverHistoryRow = HandoverRecord & {
  found_item?: FoundItem | null;
  student?: Pick<Profile, 'full_name' | 'email' | 'student_id'> | null;
  staff?: Pick<Profile, 'full_name' | 'email'> | null;
  claim?: Pick<ItemClaim, 'claim_code' | 'identifying_proof'> | null;
};

const STAFF_NAV_ITEMS: DashboardNavItem[] = [
  {
    label: 'Staff Desk',
    to: '/staff',
    icon: <LayoutDashboard className="h-4 w-4" />,
    end: true,
  },
  {
    label: 'Claims Queue',
    to: '/claims',
    icon: <ClipboardCheck className="h-4 w-4" />,
  },
  {
    label: 'Browse Lost',
    to: '/browse/lost',
    icon: <PackageSearch className="h-4 w-4" />,
  },
  {
    label: 'Browse Found',
    to: '/browse/found',
    icon: <PackageCheck className="h-4 w-4" />,
  },
];

const VERIFICATION_METHODS = [
  'University ID Card',
  'Government ID',
  'Passport',
  "Driver's License",
];

export function StaffDashboardPage() {
  const { user, profile } = useAuth();
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState<StaffTab>('verification');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [foundItems, setFoundItems] = useState<StaffFoundItem[]>([]);
  const [approvedClaims, setApprovedClaims] = useState<ApprovedClaimForHandover[]>([]);
  const [handoverHistory, setHandoverHistory] = useState<HandoverHistoryRow[]>([]);

  const [itemSearch, setItemSearch] = useState('');
  const [verificationFilter, setVerificationFilter] = useState<'all' | 'verified' | 'unverified'>('all');

  // Physical verification modal
  const [verifyingItem, setVerifyingItem] = useState<StaffFoundItem | null>(null);
  const [storageInput, setStorageInput] = useState('');
  const [isVerifiedInput, setIsVerifiedInput] = useState(true);
  const [savingVerification, setSavingVerification] = useState(false);

  // Handover modal
  const [handoverClaim, setHandoverClaim] = useState<ApprovedClaimForHandover | null>(null);
  const [verificationMethod, setVerificationMethod] = useState(VERIFICATION_METHODS[0]);
  const [handoverNotes, setHandoverNotes] = useState('');
  const [physicalIdChecked, setPhysicalIdChecked] = useState(false);
  const [savingHandover, setSavingHandover] = useState(false);

  const staffId = user?.id ?? profile?.id ?? '';

  const loadAll = useCallback(async () => {
    setError(null);
    try {
      const [foundData, claimsData, historyData] = await Promise.all([
        fetchStaffFoundItems(),
        fetchApprovedClaimsForHandover(),
        fetchHandoverHistory(),
      ]);

      setFoundItems(foundData as StaffFoundItem[]);
      setApprovedClaims(claimsData as ApprovedClaimForHandover[]);
      setHandoverHistory(historyData as HandoverHistoryRow[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load staff operations data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    const unsubscribe = subscribeToDashboardUpdates(
      ['found_items', 'item_claims', 'handover_records'],
      () => {
        void loadAll();
      }
    );
    return unsubscribe;
  }, [loadAll]);

  const filteredFoundItems = useMemo(() => {
    const term = itemSearch.trim().toLowerCase();
    return foundItems.filter((item) => {
      if (verificationFilter === 'verified' && !item.is_verified_physical) return false;
      if (verificationFilter === 'unverified' && item.is_verified_physical) return false;
      if (!term) return true;
      return (
        item.item_name.toLowerCase().includes(term) ||
        item.report_code.toLowerCase().includes(term) ||
        (item.storage_location ?? '').toLowerCase().includes(term)
      );
    });
  }, [foundItems, itemSearch, verificationFilter]);

  const openVerifyModal = (item: StaffFoundItem) => {
    setVerifyingItem(item);
    setStorageInput(item.storage_location ?? '');
    setIsVerifiedInput(true);
  };

  const handleSaveVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifyingItem || !staffId) return;
    setSavingVerification(true);
    try {
      await verifyPhysicalItem({
        foundItemId: verifyingItem.id,
        staffId,
        storageLocation: storageInput,
        isVerified: isVerifiedInput,
      });
      toast.success(`Item ${verifyingItem.report_code} custody updated.`);
      setVerifyingItem(null);
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update physical verification.');
    } finally {
      setSavingVerification(false);
    }
  };

  const openHandoverModal = (claim: ApprovedClaimForHandover) => {
    setHandoverClaim(claim);
    setVerificationMethod(VERIFICATION_METHODS[0]);
    setHandoverNotes('');
    setPhysicalIdChecked(false);
  };

  const handleRecordHandover = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!handoverClaim || !staffId || !physicalIdChecked) return;
    setSavingHandover(true);
    try {
      await recordHandover({
        claimId: handoverClaim.id,
        foundItemId: handoverClaim.found_item_id,
        lostItemId: handoverClaim.lost_item_id,
        studentId: handoverClaim.claimant_id,
        staffId,
        verificationMethod,
        handoverNotes,
      });
      toast.success(`Handover completed for ${handoverClaim.claim_code}. Item marked Returned.`);
      setHandoverClaim(null);
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to record handover.');
    } finally {
      setSavingHandover(false);
    }
  };

  const tabs: { id: StaffTab; label: string; icon: typeof ShieldCheck; count: number }[] = [
    {
      id: 'verification',
      label: 'Physical Verification & Storage',
      icon: PackageCheck,
      count: foundItems.length,
    },
    {
      id: 'handover',
      label: 'Approved Claims & Handover',
      icon: UserCheck,
      count: approvedClaims.length,
    },
    {
      id: 'history',
      label: 'Handover History',
      icon: History,
      count: handoverHistory.length,
    },
  ];

  return (
    <DashboardLayout
      title="Staff & Security Desk"
      subtitle="Verify physical custody, assign storage lockers, and complete student handovers."
      roleLabel="Campus Staff"
      navItems={STAFF_NAV_ITEMS}
      actions={
        <Button variant="outline" size="sm" onClick={() => void loadAll()}>
          Refresh Queue
        </Button>
      }
    >
      <PageTransition className="space-y-6">
        {/* Quick Summary Strip */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Card padding="md">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Pending Physical Check
            </p>
            <p className="font-display mt-2 text-2xl font-bold text-[#0A192F] dark:text-white">
              {foundItems.filter((i) => !i.is_verified_physical).length}
            </p>
          </Card>
          <Card padding="md">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Ready for Handover
            </p>
            <p className="font-display mt-2 text-2xl font-bold text-[#3B82F6]">
              {approvedClaims.length}
            </p>
          </Card>
          <Card padding="md">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Completed Handovers
            </p>
            <p className="font-display mt-2 text-2xl font-bold text-emerald-600 dark:text-emerald-400">
              {handoverHistory.length}
            </p>
          </Card>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3 dark:border-[#1E3A5F]">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                  active
                    ? 'bg-[#0A192F] text-white shadow-sm dark:bg-[#3B82F6]'
                    : 'bg-white text-slate-600 hover:bg-slate-100 hover:text-[#0A192F] dark:bg-[#112240] dark:text-slate-300 dark:hover:bg-[#1E3A5F]'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold ${
                    active
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-100 text-slate-700 dark:bg-[#0A192F] dark:text-slate-300'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <Card key={i} padding="md">
                <Skeleton className="h-5 w-40" />
                <Skeleton className="mt-3 h-4 w-full" />
                <Skeleton className="mt-2 h-4 w-2/3" />
              </Card>
            ))}
          </div>
        ) : error ? (
          <ErrorState message={error} onRetry={() => void loadAll()} />
        ) : (
          <>
            {/* TAB 1: PHYSICAL VERIFICATION & STORAGE */}
            {activeTab === 'verification' && (
              <Card padding="md" className="space-y-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="relative flex-1 max-w-md">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={itemSearch}
                      onChange={(e) => setItemSearch(e.target.value)}
                      placeholder="Search by code, item name, or locker..."
                      className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm dark:border-[#1E3A5F] dark:bg-[#0A192F] dark:text-white"
                    />
                  </div>
                  <select
                    value={verificationFilter}
                    onChange={(e) =>
                      setVerificationFilter(e.target.value as 'all' | 'verified' | 'unverified')
                    }
                    className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-[#1E3A5F] dark:bg-[#0A192F] dark:text-white"
                  >
                    <option value="all">All Found Items</option>
                    <option value="unverified">Pending Verification</option>
                    <option value="verified">Physically Verified</option>
                  </select>
                </div>

                {filteredFoundItems.length === 0 ? (
                  <EmptyState title="No found items match your filter" />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-[#1E3A5F] dark:text-slate-400">
                        <tr>
                          <th className="px-3 py-3">Item</th>
                          <th className="px-3 py-3">Found Location</th>
                          <th className="px-3 py-3">Storage Locker</th>
                          <th className="px-3 py-3">Physical Check</th>
                          <th className="px-3 py-3">Status</th>
                          <th className="px-3 py-3 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-[#1E3A5F]">
                        {filteredFoundItems.map((item) => (
                          <tr key={item.id}>
                            <td className="px-3 py-3">
                              <div className="font-semibold text-[#0A192F] dark:text-white">
                                {item.item_name}
                              </div>
                              <div className="text-xs text-slate-500 dark:text-slate-400">
                                {item.report_code} • {item.category?.name ?? 'Uncategorized'}
                              </div>
                            </td>
                            <td className="px-3 py-3 text-xs text-slate-600 dark:text-slate-300">
                              <div>{item.location?.name ?? 'N/A'}</div>
                              <div>Found: {item.found_date}</div>
                            </td>
                            <td className="px-3 py-3 text-xs font-medium text-[#0A192F] dark:text-slate-200">
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="h-3.5 w-3.5 text-[#3B82F6]" />
                                {item.storage_location || 'Unassigned'}
                              </span>
                            </td>
                            <td className="px-3 py-3">
                              <StatusBadge
                                status={item.is_verified_physical ? 'Verified' : 'Pending'}
                                size="sm"
                              />
                            </td>
                            <td className="px-3 py-3">
                              <StatusBadge status={item.status} size="sm" />
                            </td>
                            <td className="px-3 py-3 text-right">
                              <Button
                                size="sm"
                                variant={item.is_verified_physical ? 'outline' : 'primary'}
                                onClick={() => openVerifyModal(item)}
                              >
                                {item.is_verified_physical ? 'Update Storage' : 'Verify & Store'}
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </Card>
            )}

            {/* TAB 2: APPROVED CLAIMS & HANDOVER */}
            {activeTab === 'handover' && (
              <div className="space-y-4">
                {approvedClaims.length === 0 ? (
                  <EmptyState
                    title="No approved claims awaiting handover"
                    description="Claims approved by an administrator will appear here for physical ID verification and release."
                  />
                ) : (
                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    {approvedClaims.map((claim) => (
                      <Card key={claim.id} padding="md" className="flex flex-col justify-between gap-4">
                        <div className="space-y-3">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <span className="text-xs font-semibold text-[#3B82F6]">
                                {claim.claim_code}
                              </span>
                              <h3 className="font-display text-base font-bold text-[#0A192F] dark:text-white">
                                {claim.found_item?.item_name ?? 'Found Item'}
                              </h3>
                              <p className="text-xs text-slate-500 dark:text-slate-400">
                                Storage: {claim.found_item?.storage_location ?? 'Not assigned'} •
                                Code: {claim.found_item?.report_code ?? 'N/A'}
                              </p>
                            </div>
                            <StatusBadge status={claim.status} size="sm" />
                          </div>

                          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-[#1E3A5F] dark:bg-[#0A192F]/60">
                            <p className="font-semibold text-[#0A192F] dark:text-white">
                              Claimant Identity
                            </p>
                            <p className="mt-1 text-slate-700 dark:text-slate-200">
                              {claim.claimant?.full_name ?? 'Unknown'} • Student ID:{' '}
                              <span className="font-mono font-semibold">
                                {claim.claimant?.student_id ?? 'Not Provided'}
                              </span>
                            </p>
                            <p className="text-slate-500 dark:text-slate-400">
                              {claim.claimant?.email}
                            </p>
                          </div>

                          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs dark:border-amber-500/30 dark:bg-amber-950/20">
                            <p className="font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                              Hidden Identifying Details (Verify Physically)
                            </p>
                            <p className="mt-1 text-slate-800 dark:text-slate-100">
                              {claim.found_item?.hidden_identifying_details ||
                                'No hidden details recorded.'}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between border-t border-slate-100 pt-3 dark:border-[#1E3A5F]">
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            Approved{' '}
                            {claim.reviewed_at
                              ? new Date(claim.reviewed_at).toLocaleDateString()
                              : ''}
                          </span>
                          <Button
                            size="sm"
                            variant="primary"
                            leftIcon={<CheckCircle2 className="h-4 w-4" />}
                            onClick={() => openHandoverModal(claim)}
                          >
                            Record Handover
                          </Button>
                        </div>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: HANDOVER HISTORY */}
            {activeTab === 'history' && (
              <Card padding="md" className="space-y-4">
                <h2 className="font-display text-lg font-bold text-[#0A192F] dark:text-white">
                  Completed Handover Audit Log
                </h2>
                {handoverHistory.length === 0 ? (
                  <EmptyState title="No completed handovers yet" />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-[#1E3A5F] dark:text-slate-400">
                        <tr>
                          <th className="px-3 py-3">Found Item</th>
                          <th className="px-3 py-3">Student</th>
                          <th className="px-3 py-3">Handled By</th>
                          <th className="px-3 py-3">Verification Method</th>
                          <th className="px-3 py-3">Handed Over At</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-[#1E3A5F]">
                        {handoverHistory.map((row) => (
                          <tr key={row.id}>
                            <td className="px-3 py-3">
                              <div className="font-semibold text-[#0A192F] dark:text-white">
                                {row.found_item?.item_name ?? 'Item'}
                              </div>
                              <div className="text-xs text-slate-500 dark:text-slate-400">
                                {row.found_item?.report_code ?? ''} •{' '}
                                {row.claim?.claim_code ?? ''}
                              </div>
                            </td>
                            <td className="px-3 py-3 text-xs text-slate-700 dark:text-slate-200">
                              <div className="font-medium">{row.student?.full_name ?? 'Student'}</div>
                              <div>{row.student?.student_id ?? row.student?.email ?? ''}</div>
                            </td>
                            <td className="px-3 py-3 text-xs text-slate-600 dark:text-slate-300">
                              {row.staff?.full_name ?? 'Staff'}
                            </td>
                            <td className="px-3 py-3 text-xs">
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 font-medium text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                                <ShieldCheck className="h-3.5 w-3.5" />
                                {row.verification_method}
                              </span>
                            </td>
                            <td className="px-3 py-3 text-xs text-slate-500 dark:text-slate-400">
                              {new Date(row.handed_over_at).toLocaleString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </Card>
            )}
          </>
        )}
      </PageTransition>

      {/* Physical Verification & Storage Modal */}
      <Modal
        open={Boolean(verifyingItem)}
        onClose={() => !savingVerification && setVerifyingItem(null)}
        title={
          verifyingItem
            ? `Physical Verification — ${verifyingItem.report_code}`
            : ''
        }
        description="Confirm item custody and assign its secure campus storage location."
      >
        <form onSubmit={handleSaveVerification} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Storage Location / Locker
            </label>
            <input
              type="text"
              required
              value={storageInput}
              onChange={(e) => setStorageInput(e.target.value)}
              placeholder="e.g. Security Desk Locker B-12"
              className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-[#1E3A5F] dark:bg-[#0A192F] dark:text-white"
            />
          </div>

          <label className="flex items-center gap-2.5 text-sm text-[#0A192F] dark:text-slate-200">
            <input
              type="checkbox"
              checked={isVerifiedInput}
              onChange={(e) => setIsVerifiedInput(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-[#3B82F6]"
            />
            <span>Mark item as physically inspected and verified in custody</span>
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setVerifyingItem(null)}
              disabled={savingVerification}
            >
              Cancel
            </Button>
            <Button type="submit" loading={savingVerification}>
              Save Custody Details
            </Button>
          </div>
        </form>
      </Modal>

      {/* Handover Modal */}
      <Modal
        open={Boolean(handoverClaim)}
        onClose={() => !savingHandover && setHandoverClaim(null)}
        title={handoverClaim ? `Complete Handover — ${handoverClaim.claim_code}` : ''}
        description="Verify the claimant's physical ID before releasing the item."
      >
        {handoverClaim && (
          <form onSubmit={handleRecordHandover} className="space-y-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-[#1E3A5F] dark:bg-[#0A192F]/60">
              <p className="font-semibold text-[#0A192F] dark:text-white">
                {handoverClaim.found_item?.item_name} ({handoverClaim.found_item?.report_code})
              </p>
              <p className="mt-1 text-slate-600 dark:text-slate-300">
                Recipient: {handoverClaim.claimant?.full_name} • Student ID:{' '}
                <span className="font-mono font-semibold">
                  {handoverClaim.claimant?.student_id ?? 'N/A'}
                </span>
              </p>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Verification Method
              </label>
              <select
                value={verificationMethod}
                onChange={(e) => setVerificationMethod(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-[#1E3A5F] dark:bg-[#0A192F] dark:text-white"
              >
                {VERIFICATION_METHODS.map((method) => (
                  <option key={method} value={method}>
                    {method}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Handover Notes (Optional)
              </label>
              <textarea
                rows={3}
                value={handoverNotes}
                onChange={(e) => setHandoverNotes(e.target.value)}
                placeholder="Condition notes, ID last 4 digits, or remarks..."
                className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm dark:border-[#1E3A5F] dark:bg-[#0A192F] dark:text-white"
              />
            </div>

            <label className="flex items-start gap-2.5 text-sm text-[#0A192F] dark:text-slate-200">
              <input
                type="checkbox"
                required
                checked={physicalIdChecked}
                onChange={(e) => setPhysicalIdChecked(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#3B82F6]"
              />
              <span>
                I confirm I have physically verified the student&apos;s ID and matched hidden
                identifying details before handing over this item.
              </span>
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setHandoverClaim(null)}
                disabled={savingHandover}
              >
                Cancel
              </Button>
              <Button type="submit" loading={savingHandover} disabled={!physicalIdChecked}>
                Confirm Handover &amp; Mark Returned
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </DashboardLayout>
  );
}
