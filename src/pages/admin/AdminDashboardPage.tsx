import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Bell,
  CheckCircle2,
  ClipboardCheck,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  FolderTree,
  History,
  LayoutDashboard,
  MapPin,
  PackageCheck,
  PackageSearch,
  Plus,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  Users,
  XCircle,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  createCampusLocation,
  createCategory,
  fetchActivityLogs,
  fetchAdminMetrics,
  fetchAllFoundReports,
  fetchAllLostReports,
  fetchAllProfiles,
  sendBroadcastNotification,
  toggleCategoryActive,
  toggleLocationActive,
  updateProfileRole,
  updateProfileStatus,
  updateReportStatus,
  type AdminMetrics,
} from '../../services/adminService';
import { fetchAllClaims, reviewClaim, type ItemClaimWithDetails } from '../../services/claimsService';
import { fetchCampusLocations, fetchCategories } from '../../services/itemsService';
import { subscribeToDashboardUpdates } from '../../services/notificationsService';
import type {
  ActivityLog,
  CampusLocation,
  Category,
  FoundItem,
  LostItem,
  Profile,
  ReportStatus,
  UserRole,
} from '../../types/database';
import { exportToExcel, exportToPDF } from '../../utils/exportReports';
import { DashboardLayout, type DashboardNavItem } from '../../components/layout/DashboardLayout';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { EmptyState } from '../../components/ui/EmptyState';
import { ErrorState } from '../../components/ui/ErrorState';
import { Modal } from '../../components/ui/Modal';
import { PageTransition } from '../../components/ui/PageTransition';
import { Skeleton } from '../../components/ui/Skeleton';
import { StatusBadge } from '../../components/ui/StatusBadge';

type AdminTab =
  | 'overview'
  | 'lost'
  | 'found'
  | 'claims'
  | 'users'
  | 'taxonomy'
  | 'logs';

type AdminLostItem = LostItem & {
  category?: Category | null;
  location?: CampusLocation | null;
  reporter?: Pick<Profile, 'full_name' | 'email' | 'student_id'> | null;
};

type AdminFoundItem = FoundItem & {
  category?: Category | null;
  location?: CampusLocation | null;
  reporter?: Pick<Profile, 'full_name' | 'email' | 'student_id'> | null;
};

type AdminActivityLog = ActivityLog & {
  actor?: Pick<Profile, 'full_name' | 'email' | 'role'> | null;
};

const ADMIN_NAV_ITEMS: DashboardNavItem[] = [
  {
    label: 'Admin Console',
    to: '/admin',
    icon: <LayoutDashboard className="h-4 w-4" />,
    end: true,
  },
  {
    label: 'Staff Desk',
    to: '/staff',
    icon: <ShieldCheck className="h-4 w-4" />,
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

const PIE_COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#6366F1', '#EF4444', '#8B5CF6', '#64748B'];

const REPORT_STATUS_OPTIONS: ReportStatus[] = [
  'Pending',
  'Under Review',
  'Approved',
  'Matched',
  'Claimed',
  'Rejected',
  'Returned',
  'Closed',
];

export function AdminDashboardPage() {
  const { user, profile } = useAuth();
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [metrics, setMetrics] = useState<AdminMetrics>({
    totalStudents: 0,
    totalLostItems: 0,
    totalFoundItems: 0,
    pendingClaims: 0,
    approvedClaims: 0,
    rejectedClaims: 0,
    returnedItems: 0,
  });
  const [lostReports, setLostReports] = useState<AdminLostItem[]>([]);
  const [foundReports, setFoundReports] = useState<AdminFoundItem[]>([]);
  const [claims, setClaims] = useState<ItemClaimWithDetails[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [locations, setLocations] = useState<CampusLocation[]>([]);
  const [activityLogs, setActivityLogs] = useState<AdminActivityLog[]>([]);

  // Filters
  const [lostStatusFilter, setLostStatusFilter] = useState<string>('all');
  const [lostSearch, setLostSearch] = useState('');
  const [foundStatusFilter, setFoundStatusFilter] = useState<string>('all');
  const [foundSearch, setFoundSearch] = useState('');
  const [claimFilter, setClaimFilter] = useState<'actionable' | 'all'>('actionable');
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState<string>('all');

  // Report moderation modal
  const [reportModal, setReportModal] = useState<{
    type: 'lost' | 'found';
    item: AdminLostItem | AdminFoundItem;
    nextStatus: ReportStatus;
    isSuspicious: boolean;
  } | null>(null);
  const [adminNotesInput, setAdminNotesInput] = useState('');
  const [savingReport, setSavingReport] = useState(false);

  // Found item confidential details modal
  const [inspectFoundItem, setInspectFoundItem] = useState<AdminFoundItem | null>(null);

  // Claim review modal
  const [reviewingClaim, setReviewingClaim] = useState<ItemClaimWithDetails | null>(null);
  const [reviewNotesInput, setReviewNotesInput] = useState('');
  const [savingClaim, setSavingClaim] = useState(false);

  // User role/status confirmation
  const [userConfirm, setUserConfirm] = useState<{
    target: Profile;
    action: 'toggle_active' | 'change_role';
    nextRole?: UserRole;
  } | null>(null);
  const [savingUser, setSavingUser] = useState(false);

  // Taxonomy forms
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryDesc, setNewCategoryDesc] = useState('');
  const [creatingCategory, setCreatingCategory] = useState(false);
  const [newLocationName, setNewLocationName] = useState('');
  const [newLocationCode, setNewLocationCode] = useState('');
  const [newLocationZone, setNewLocationZone] = useState('');
  const [creatingLocation, setCreatingLocation] = useState(false);

  // Broadcast notification form
  const [broadcastTitle, setBroadcastTitle] = useState('');
  const [broadcastMessage, setBroadcastMessage] = useState('');
  const [broadcastRole, setBroadcastRole] = useState<UserRole | 'all'>('all');
  const [sendingBroadcast, setSendingBroadcast] = useState(false);

  const actorId = user?.id ?? profile?.id ?? '';

  const loadAll = useCallback(async () => {
    setError(null);
    try {
      const [
        metricsData,
        lostData,
        foundData,
        claimsData,
        profilesData,
        categoriesData,
        locationsData,
        logsData,
      ] = await Promise.all([
        fetchAdminMetrics(),
        fetchAllLostReports(),
        fetchAllFoundReports(),
        fetchAllClaims(),
        fetchAllProfiles(),
        fetchCategories(),
        fetchCampusLocations(),
        fetchActivityLogs(60),
      ]);

      setMetrics(metricsData);
      setLostReports(lostData as AdminLostItem[]);
      setFoundReports(foundData as AdminFoundItem[]);
      setClaims(claimsData);
      setProfiles(profilesData);
      setCategories(categoriesData);
      setLocations(locationsData);
      setActivityLogs(logsData as AdminActivityLog[]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to load admin dashboard data.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    const unsubscribe = subscribeToDashboardUpdates(
      ['lost_items', 'found_items', 'item_claims', 'profiles', 'handover_records'],
      () => {
        void loadAll();
      }
    );
    return unsubscribe;
  }, [loadAll]);

  // Analytics derived data
  const categoryChartData = useMemo(() => {
    const counts = new Map<string, { category: string; lost: number; found: number }>();
    for (const item of lostReports) {
      const name = item.category?.name ?? 'Uncategorized';
      const entry = counts.get(name) ?? { category: name, lost: 0, found: 0 };
      entry.lost += 1;
      counts.set(name, entry);
    }
    for (const item of foundReports) {
      const name = item.category?.name ?? 'Uncategorized';
      const entry = counts.get(name) ?? { category: name, lost: 0, found: 0 };
      entry.found += 1;
      counts.set(name, entry);
    }
    return Array.from(counts.values());
  }, [lostReports, foundReports]);

  const statusChartData = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of [...lostReports, ...foundReports]) {
      counts.set(item.status, (counts.get(item.status) ?? 0) + 1);
    }
    return Array.from(counts.entries()).map(([name, value]) => ({ name, value }));
  }, [lostReports, foundReports]);

  const foundItemMap = useMemo(
    () => new Map(foundReports.map((item) => [item.id, item])),
    [foundReports]
  );

  const filteredLostReports = useMemo(() => {
    const term = lostSearch.trim().toLowerCase();
    return lostReports.filter((item) => {
      if (lostStatusFilter !== 'all' && item.status !== lostStatusFilter) return false;
      if (!term) return true;
      return (
        item.item_name.toLowerCase().includes(term) ||
        item.report_code.toLowerCase().includes(term) ||
        (item.reporter?.full_name ?? '').toLowerCase().includes(term)
      );
    });
  }, [lostReports, lostStatusFilter, lostSearch]);

  const filteredFoundReports = useMemo(() => {
    const term = foundSearch.trim().toLowerCase();
    return foundReports.filter((item) => {
      if (foundStatusFilter !== 'all' && item.status !== foundStatusFilter) return false;
      if (!term) return true;
      return (
        item.item_name.toLowerCase().includes(term) ||
        item.report_code.toLowerCase().includes(term) ||
        (item.reporter?.full_name ?? '').toLowerCase().includes(term)
      );
    });
  }, [foundReports, foundStatusFilter, foundSearch]);

  const filteredClaims = useMemo(() => {
    if (claimFilter === 'all') return claims;
    return claims.filter((c) => c.status === 'Pending' || c.status === 'Under Review');
  }, [claims, claimFilter]);

  const filteredProfiles = useMemo(() => {
    const term = userSearch.trim().toLowerCase();
    return profiles.filter((p) => {
      if (userRoleFilter !== 'all' && p.role !== userRoleFilter) return false;
      if (!term) return true;
      return (
        p.full_name.toLowerCase().includes(term) ||
        p.email.toLowerCase().includes(term) ||
        (p.student_id ?? '').toLowerCase().includes(term)
      );
    });
  }, [profiles, userRoleFilter, userSearch]);

  const suspiciousReports = useMemo(() => {
    const lost = lostReports
      .filter((r) => r.is_suspicious)
      .map((r) => ({ ...r, reportType: 'Lost' as const }));
    const found = foundReports
      .filter((r) => r.is_suspicious)
      .map((r) => ({ ...r, reportType: 'Found' as const }));
    return [...lost, ...found].sort(
      (a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
    );
  }, [lostReports, foundReports]);

  // Export handlers
  const handleExportLostPDF = () => {
    const columns = ['Code', 'Item Name', 'Category', 'Location', 'Last Seen', 'Status', 'Reporter'];
    const rows = lostReports.map((item) => [
      item.report_code,
      item.item_name,
      item.category?.name ?? 'N/A',
      item.location?.name ?? 'N/A',
      item.last_seen_date,
      item.status,
      item.reporter?.full_name ?? 'Unknown',
    ]);
    exportToPDF('Find It Campus — Lost Item Reports', columns, rows, 'lost-reports.pdf');
    toast.success('Lost reports PDF exported.');
  };

  const handleExportFoundExcel = () => {
    const rows = foundReports.map((item) => ({
      ReportCode: item.report_code,
      ItemName: item.item_name,
      Category: item.category?.name ?? 'N/A',
      Location: item.location?.name ?? 'N/A',
      FoundDate: item.found_date,
      StorageLocation: item.storage_location ?? 'Not Assigned',
      PhysicallyVerified: item.is_verified_physical ? 'Yes' : 'No',
      Status: item.status,
      Suspicious: item.is_suspicious ? 'Yes' : 'No',
      Reporter: item.reporter?.full_name ?? 'Unknown',
    }));
    exportToExcel('Found Reports', rows, 'found-reports.xlsx');
    toast.success('Found reports Excel exported.');
  };

  const handleExportClaimsPDF = () => {
    const columns = ['Claim Code', 'Found Item', 'Claimant', 'Student ID', 'Status', 'Submitted'];
    const rows = claims.map((c) => [
      c.claim_code,
      c.found_item?.item_name ?? c.found_item_id,
      c.claimant?.full_name ?? 'Unknown',
      c.claimant?.student_id ?? 'N/A',
      c.status,
      new Date(c.created_at).toLocaleDateString(),
    ]);
    exportToPDF('Find It Campus — Item Claims', columns, rows, 'claims-report.pdf');
    toast.success('Claims PDF exported.');
  };

  // Report status moderation
  const openReportAction = (
    type: 'lost' | 'found',
    item: AdminLostItem | AdminFoundItem,
    nextStatus: ReportStatus,
    isSuspicious: boolean
  ) => {
    setAdminNotesInput(item.admin_notes ?? '');
    setReportModal({ type, item, nextStatus, isSuspicious });
  };

  const handleConfirmReportUpdate = async () => {
    if (!reportModal || !actorId) return;
    setSavingReport(true);
    try {
      await updateReportStatus({
        type: reportModal.type,
        id: reportModal.item.id,
        status: reportModal.nextStatus,
        adminNotes: adminNotesInput.trim() || undefined,
        isSuspicious: reportModal.isSuspicious,
        actorId,
        reporterId: reportModal.item.user_id,
        reportCode: reportModal.item.report_code,
      });
      toast.success(`Report ${reportModal.item.report_code} updated.`);
      setReportModal(null);
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update report.');
    } finally {
      setSavingReport(false);
    }
  };

  // Claim verification
  const openClaimReview = (claim: ItemClaimWithDetails) => {
    setReviewNotesInput(claim.review_notes ?? '');
    setReviewingClaim(claim);
  };

  const handleReviewClaim = async (decision: 'Under Review' | 'Approved' | 'Rejected') => {
    if (!reviewingClaim || !actorId) return;
    setSavingClaim(true);
    try {
      await reviewClaim({
        claimId: reviewingClaim.id,
        reviewerId: actorId,
        status: decision,
        reviewNotes: reviewNotesInput,
      });
      toast.success(`Claim ${reviewingClaim.claim_code} marked as ${decision}.`);
      setReviewingClaim(null);
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to review claim.');
    } finally {
      setSavingClaim(false);
    }
  };

  // User account governance
  const handleConfirmUserChange = async () => {
    if (!userConfirm || !actorId) return;
    setSavingUser(true);
    try {
      if (userConfirm.action === 'toggle_active') {
        await updateProfileStatus(userConfirm.target.id, !userConfirm.target.is_active, actorId);
        toast.success(
          `${userConfirm.target.full_name} ${
            userConfirm.target.is_active ? 'deactivated' : 'activated'
          }.`
        );
      } else if (userConfirm.action === 'change_role' && userConfirm.nextRole) {
        await updateProfileRole(userConfirm.target.id, userConfirm.nextRole, actorId);
        toast.success(`${userConfirm.target.full_name} role updated to ${userConfirm.nextRole}.`);
      }
      setUserConfirm(null);
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update user account.');
    } finally {
      setSavingUser(false);
    }
  };

  // Categories & Locations
  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    setCreatingCategory(true);
    try {
      await createCategory({
        name: newCategoryName,
        description: newCategoryDesc,
      });
      toast.success(`Category "${newCategoryName.trim()}" created.`);
      setNewCategoryName('');
      setNewCategoryDesc('');
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create category.');
    } finally {
      setCreatingCategory(false);
    }
  };

  const handleToggleCategory = async (cat: Category) => {
    try {
      await toggleCategoryActive(cat.id, !cat.is_active);
      toast.success(`Category "${cat.name}" ${cat.is_active ? 'deactivated' : 'activated'}.`);
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to toggle category.');
    }
  };

  const handleCreateLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLocationName.trim()) return;
    setCreatingLocation(true);
    try {
      await createCampusLocation({
        name: newLocationName,
        building_code: newLocationCode,
        zone: newLocationZone,
      });
      toast.success(`Location "${newLocationName.trim()}" created.`);
      setNewLocationName('');
      setNewLocationCode('');
      setNewLocationZone('');
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create location.');
    } finally {
      setCreatingLocation(false);
    }
  };

  const handleToggleLocation = async (loc: CampusLocation) => {
    try {
      await toggleLocationActive(loc.id, !loc.is_active);
      toast.success(`Location "${loc.name}" ${loc.is_active ? 'deactivated' : 'activated'}.`);
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to toggle location.');
    }
  };

  // Broadcast
  const handleSendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!broadcastTitle.trim() || !broadcastMessage.trim()) return;
    setSendingBroadcast(true);
    try {
      const count = await sendBroadcastNotification({
        title: broadcastTitle,
        message: broadcastMessage,
        targetRole: broadcastRole,
      });
      toast.success(`Broadcast sent to ${count} active account(s).`);
      setBroadcastTitle('');
      setBroadcastMessage('');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to send broadcast.');
    } finally {
      setSendingBroadcast(false);
    }
  };

  const kpiCards = [
    {
      label: 'Total Students',
      value: metrics.totalStudents,
      icon: Users,
      tone: 'bg-blue-50 text-[#3B82F6] dark:bg-[#3B82F6]/15 dark:text-[#60A5FA]',
    },
    {
      label: 'Total Lost Items',
      value: metrics.totalLostItems,
      icon: PackageSearch,
      tone: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400',
    },
    {
      label: 'Total Found Items',
      value: metrics.totalFoundItems,
      icon: PackageCheck,
      tone: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400',
    },
    {
      label: 'Pending Claims',
      value: metrics.pendingClaims,
      icon: ClipboardCheck,
      tone: 'bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400',
    },
    {
      label: 'Approved Claims',
      value: metrics.approvedClaims,
      icon: CheckCircle2,
      tone: 'bg-teal-50 text-teal-600 dark:bg-teal-500/15 dark:text-teal-400',
    },
    {
      label: 'Rejected Claims',
      value: metrics.rejectedClaims,
      icon: XCircle,
      tone: 'bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400',
    },
    {
      label: 'Returned Items',
      value: metrics.returnedItems,
      icon: ShieldCheck,
      tone: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400',
    },
  ];

  const tabs: { id: AdminTab; label: string; icon: typeof BarChart3; count?: number }[] = [
    { id: 'overview', label: 'Overview & Analytics', icon: BarChart3 },
    { id: 'lost', label: 'Lost Reports', icon: PackageSearch, count: lostReports.length },
    { id: 'found', label: 'Found Reports', icon: PackageCheck, count: foundReports.length },
    {
      id: 'claims',
      label: 'Claim Verification',
      icon: ClipboardCheck,
      count: claims.filter((c) => c.status === 'Pending' || c.status === 'Under Review').length,
    },
    { id: 'users', label: 'Users & Staff', icon: Users, count: profiles.length },
    { id: 'taxonomy', label: 'Categories & Locations', icon: FolderTree },
    { id: 'logs', label: 'Notifications & Logs', icon: Bell, count: suspiciousReports.length },
  ];

  return (
    <DashboardLayout
      title="Admin Governance Console"
      subtitle="Campus-wide analytics, claim verification, user roles, and security audit trail."
      roleLabel="Administrator"
      navItems={ADMIN_NAV_ITEMS}
      actions={
        <Button variant="outline" size="sm" onClick={() => void loadAll()}>
          Refresh Data
        </Button>
      }
    >
      <PageTransition className="space-y-6">
        {/* Tab Strip */}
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
                {tab.count !== undefined && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold ${
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-100 text-slate-700 dark:bg-[#0A192F] dark:text-slate-300'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 7 }).map((_, i) => (
              <Card key={i} padding="md">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="mt-3 h-8 w-16" />
              </Card>
            ))}
          </div>
        ) : error ? (
          <ErrorState message={error} onRetry={() => void loadAll()} />
        ) : (
          <>
            {/* TAB 1: OVERVIEW & ANALYTICS */}
            {activeTab === 'overview' && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-lg font-bold text-[#0A192F] dark:text-white">
                      Campus Metrics & Exports
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Real-time totals synced with Supabase tables.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      leftIcon={<FileText className="h-4 w-4" />}
                      onClick={handleExportLostPDF}
                    >
                      Export Lost Reports (PDF)
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      leftIcon={<FileSpreadsheet className="h-4 w-4" />}
                      onClick={handleExportFoundExcel}
                    >
                      Export Found Reports (Excel)
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      leftIcon={<Download className="h-4 w-4" />}
                      onClick={handleExportClaimsPDF}
                    >
                      Export Claims (PDF)
                    </Button>
                  </div>
                </div>

                {/* 7 KPI Cards */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {kpiCards.map((kpi) => {
                    const Icon = kpi.icon;
                    return (
                      <Card key={kpi.label} padding="md" hover3d>
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            {kpi.label}
                          </span>
                          <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${kpi.tone}`}>
                            <Icon className="h-4 w-4" />
                          </div>
                        </div>
                        <p className="font-display mt-3 text-3xl font-bold text-[#0A192F] dark:text-white">
                          {kpi.value}
                        </p>
                      </Card>
                    );
                  })}
                </div>

                {/* Recharts */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                  <Card padding="md">
                    <h3 className="font-display text-base font-semibold text-[#0A192F] dark:text-white">
                      Lost vs Found by Category
                    </h3>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      Distribution of reported items across campus categories
                    </p>
                    <div className="mt-4 h-72 w-full">
                      {categoryChartData.length === 0 ? (
                        <EmptyState title="No category data yet" />
                      ) : (
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={categoryChartData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" opacity={0.35} />
                            <XAxis dataKey="category" tick={{ fontSize: 12 }} />
                            <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                            <Tooltip />
                            <Legend />
                            <Bar dataKey="lost" name="Lost Items" fill="#F59E0B" radius={[6, 6, 0, 0]} />
                            <Bar dataKey="found" name="Found Items" fill="#3B82F6" radius={[6, 6, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      )}
                    </div>
                  </Card>

                  <Card padding="md">
                    <h3 className="font-display text-base font-semibold text-[#0A192F] dark:text-white">
                      Report Status Breakdown
                    </h3>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      Combined lifecycle states of lost and found reports
                    </p>
                    <div className="mt-4 h-72 w-full">
                      {statusChartData.length === 0 ? (
                        <EmptyState title="No status data yet" />
                      ) : (
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={statusChartData}
                              dataKey="value"
                              nameKey="name"
                              cx="50%"
                              cy="50%"
                              outerRadius={92}
                              label
                            >
                              {statusChartData.map((entry, idx) => (
                                <Cell
                                  key={entry.name}
                                  fill={PIE_COLORS[idx % PIE_COLORS.length]}
                                />
                              ))}
                            </Pie>
                            <Tooltip />
                            <Legend />
                          </PieChart>
                        </ResponsiveContainer>
                      )}
                    </div>
                  </Card>
                </div>
              </div>
            )}

            {/* TAB 2: LOST REPORTS */}
            {activeTab === 'lost' && (
              <Card padding="md" className="space-y-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="relative flex-1 max-w-md">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={lostSearch}
                      onChange={(e) => setLostSearch(e.target.value)}
                      placeholder="Search by code, item name, or reporter..."
                      className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm text-[#0A192F] focus:border-[#3B82F6] focus:outline-none dark:border-[#1E3A5F] dark:bg-[#0A192F] dark:text-white"
                    />
                  </div>
                  <select
                    value={lostStatusFilter}
                    onChange={(e) => setLostStatusFilter(e.target.value)}
                    className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-[#0A192F] dark:border-[#1E3A5F] dark:bg-[#0A192F] dark:text-white"
                  >
                    <option value="all">All Statuses</option>
                    {REPORT_STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                {filteredLostReports.length === 0 ? (
                  <EmptyState title="No lost reports match your filter" />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-[#1E3A5F] dark:text-slate-400">
                        <tr>
                          <th className="px-3 py-3">Report</th>
                          <th className="px-3 py-3">Reporter</th>
                          <th className="px-3 py-3">Location & Date</th>
                          <th className="px-3 py-3">Status</th>
                          <th className="px-3 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-[#1E3A5F]">
                        {filteredLostReports.map((item) => (
                          <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-[#0A192F]/40">
                            <td className="px-3 py-3">
                              <div className="font-semibold text-[#0A192F] dark:text-white">
                                {item.item_name}
                              </div>
                              <div className="text-xs text-slate-500 dark:text-slate-400">
                                {item.report_code} • {item.category?.name ?? 'Uncategorized'}
                              </div>
                              {item.is_suspicious && (
                                <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-700 dark:bg-rose-500/20 dark:text-rose-300">
                                  <AlertTriangle className="h-3 w-3" />
                                  Suspicious
                                </span>
                              )}
                            </td>
                            <td className="px-3 py-3 text-xs text-slate-600 dark:text-slate-300">
                              <div className="font-medium">{item.reporter?.full_name ?? 'Unknown'}</div>
                              <div>{item.reporter?.student_id ?? item.reporter?.email ?? ''}</div>
                            </td>
                            <td className="px-3 py-3 text-xs text-slate-600 dark:text-slate-300">
                              <div>{item.location?.name ?? 'N/A'}</div>
                              <div>Last seen: {item.last_seen_date}</div>
                            </td>
                            <td className="px-3 py-3">
                              <StatusBadge status={item.status} size="sm" />
                            </td>
                            <td className="px-3 py-3">
                              <div className="flex flex-wrap justify-end gap-1.5">
                                <Button
                                  size="sm"
                                  variant="secondary"
                                  onClick={() =>
                                    openReportAction('lost', item, 'Approved', item.is_suspicious)
                                  }
                                >
                                  Approve
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() =>
                                    openReportAction('lost', item, 'Under Review', item.is_suspicious)
                                  }
                                >
                                  Review
                                </Button>
                                <Button
                                  size="sm"
                                  variant="danger"
                                  onClick={() =>
                                    openReportAction('lost', item, 'Rejected', item.is_suspicious)
                                  }
                                >
                                  Reject
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() =>
                                    openReportAction(
                                      'lost',
                                      item,
                                      item.status,
                                      !item.is_suspicious
                                    )
                                  }
                                >
                                  {item.is_suspicious ? 'Unflag' : 'Flag'}
                                </Button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </Card>
            )}

            {/* TAB 3: FOUND REPORTS */}
            {activeTab === 'found' && (
              <Card padding="md" className="space-y-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="relative flex-1 max-w-md">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={foundSearch}
                      onChange={(e) => setFoundSearch(e.target.value)}
                      placeholder="Search found reports..."
                      className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm text-[#0A192F] focus:border-[#3B82F6] focus:outline-none dark:border-[#1E3A5F] dark:bg-[#0A192F] dark:text-white"
                    />
                  </div>
                  <select
                    value={foundStatusFilter}
                    onChange={(e) => setFoundStatusFilter(e.target.value)}
                    className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-[#0A192F] dark:border-[#1E3A5F] dark:bg-[#0A192F] dark:text-white"
                  >
                    <option value="all">All Statuses</option>
                    {REPORT_STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                {filteredFoundReports.length === 0 ? (
                  <EmptyState title="No found reports match your filter" />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-[#1E3A5F] dark:text-slate-400">
                        <tr>
                          <th className="px-3 py-3">Found Item</th>
                          <th className="px-3 py-3">Location & Storage</th>
                          <th className="px-3 py-3">Status</th>
                          <th className="px-3 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-[#1E3A5F]">
                        {filteredFoundReports.map((item) => (
                          <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-[#0A192F]/40">
                            <td className="px-3 py-3">
                              <div className="font-semibold text-[#0A192F] dark:text-white">
                                {item.item_name}
                              </div>
                              <div className="text-xs text-slate-500 dark:text-slate-400">
                                {item.report_code} • {item.category?.name ?? 'Uncategorized'}
                              </div>
                              {item.is_suspicious && (
                                <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-700 dark:bg-rose-500/20 dark:text-rose-300">
                                  <AlertTriangle className="h-3 w-3" />
                                  Suspicious
                                </span>
                              )}
                            </td>
                            <td className="px-3 py-3 text-xs text-slate-600 dark:text-slate-300">
                              <div>{item.location?.name ?? 'N/A'}</div>
                              <div>Storage: {item.storage_location ?? 'Unassigned'}</div>
                            </td>
                            <td className="px-3 py-3">
                              <StatusBadge status={item.status} size="sm" />
                            </td>
                            <td className="px-3 py-3">
                              <div className="flex flex-wrap justify-end gap-1.5">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  leftIcon={<Eye className="h-3.5 w-3.5" />}
                                  onClick={() => setInspectFoundItem(item)}
                                >
                                  Details
                                </Button>
                                <Button
                                  size="sm"
                                  variant="secondary"
                                  onClick={() =>
                                    openReportAction('found', item, 'Approved', item.is_suspicious)
                                  }
                                >
                                  Approve
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() =>
                                    openReportAction('found', item, 'Under Review', item.is_suspicious)
                                  }
                                >
                                  Review
                                </Button>
                                <Button
                                  size="sm"
                                  variant="danger"
                                  onClick={() =>
                                    openReportAction('found', item, 'Rejected', item.is_suspicious)
                                  }
                                >
                                  Reject
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() =>
                                    openReportAction(
                                      'found',
                                      item,
                                      item.status,
                                      !item.is_suspicious
                                    )
                                  }
                                >
                                  {item.is_suspicious ? 'Unflag' : 'Flag'}
                                </Button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </Card>
            )}

            {/* TAB 4: CLAIM VERIFICATION */}
            {activeTab === 'claims' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-display text-lg font-bold text-[#0A192F] dark:text-white">
                    Claim Verification Queue
                  </h2>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant={claimFilter === 'actionable' ? 'primary' : 'outline'}
                      onClick={() => setClaimFilter('actionable')}
                    >
                      Pending & Under Review
                    </Button>
                    <Button
                      size="sm"
                      variant={claimFilter === 'all' ? 'primary' : 'outline'}
                      onClick={() => setClaimFilter('all')}
                    >
                      All Claims
                    </Button>
                  </div>
                </div>

                {filteredClaims.length === 0 ? (
                  <EmptyState
                    title="No claims in this queue"
                    description="All pending ownership claims have been reviewed."
                  />
                ) : (
                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    {filteredClaims.map((claim) => {
                      const fullFound = foundItemMap.get(claim.found_item_id);
                      return (
                        <Card key={claim.id} padding="md" className="flex flex-col justify-between gap-4">
                          <div className="space-y-3">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <span className="text-xs font-semibold text-[#3B82F6]">
                                  {claim.claim_code}
                                </span>
                                <h3 className="font-display text-base font-bold text-[#0A192F] dark:text-white">
                                  {claim.found_item?.item_name ?? fullFound?.item_name ?? 'Found Item'}
                                </h3>
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                  Claimant: {claim.claimant?.full_name ?? 'Unknown'} (
                                  {claim.claimant?.student_id ?? claim.claimant?.email ?? 'N/A'})
                                </p>
                              </div>
                              <StatusBadge status={claim.status} size="sm" />
                            </div>

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-[#1E3A5F] dark:bg-[#0A192F]/70">
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                  Claimant Identifying Proof
                                </p>
                                <p className="mt-1 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                                  {claim.identifying_proof}
                                </p>
                              </div>
                              <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 dark:border-amber-500/30 dark:bg-amber-950/20">
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                                  Hidden Identifying Details
                                </p>
                                <p className="mt-1 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                                  {fullFound?.hidden_identifying_details ||
                                    'No hidden details recorded on found report.'}
                                </p>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center justify-between border-t border-slate-100 pt-3 dark:border-[#1E3A5F]">
                            <span className="text-xs text-slate-500 dark:text-slate-400">
                              Submitted {new Date(claim.created_at).toLocaleDateString()}
                            </span>
                            <Button
                              size="sm"
                              variant="primary"
                              onClick={() => openClaimReview(claim)}
                            >
                              Verify & Decide
                            </Button>
                          </div>
                        </Card>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* TAB 5: USERS & STAFF */}
            {activeTab === 'users' && (
              <Card padding="md" className="space-y-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="relative flex-1 max-w-md">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      placeholder="Search by name, email, or student ID..."
                      className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm text-[#0A192F] focus:border-[#3B82F6] focus:outline-none dark:border-[#1E3A5F] dark:bg-[#0A192F] dark:text-white"
                    />
                  </div>
                  <select
                    value={userRoleFilter}
                    onChange={(e) => setUserRoleFilter(e.target.value)}
                    className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-[#0A192F] dark:border-[#1E3A5F] dark:bg-[#0A192F] dark:text-white"
                  >
                    <option value="all">All Roles</option>
                    <option value="student">Student</option>
                    <option value="staff">Staff</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>

                {filteredProfiles.length === 0 ? (
                  <EmptyState title="No user accounts found" />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-[#1E3A5F] dark:text-slate-400">
                        <tr>
                          <th className="px-3 py-3">User</th>
                          <th className="px-3 py-3">Student ID / Dept</th>
                          <th className="px-3 py-3">Role</th>
                          <th className="px-3 py-3">Account Status</th>
                          <th className="px-3 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-[#1E3A5F]">
                        {filteredProfiles.map((account) => (
                          <tr key={account.id}>
                            <td className="px-3 py-3">
                              <div className="font-semibold text-[#0A192F] dark:text-white">
                                {account.full_name}
                              </div>
                              <div className="text-xs text-slate-500 dark:text-slate-400">
                                {account.email}
                              </div>
                            </td>
                            <td className="px-3 py-3 text-xs text-slate-600 dark:text-slate-300">
                              <div>{account.student_id ?? 'N/A'}</div>
                              <div>{account.department ?? 'General'}</div>
                            </td>
                            <td className="px-3 py-3">
                              <select
                                aria-label={`Change role for ${account.full_name}`}
                                value={account.role}
                                onChange={(e) => {
                                  const nextRole = e.target.value as UserRole;
                                  if (nextRole !== account.role) {
                                    setUserConfirm({
                                      target: account,
                                      action: 'change_role',
                                      nextRole,
                                    });
                                  }
                                }}
                                className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs font-medium text-[#0A192F] dark:border-[#1E3A5F] dark:bg-[#0A192F] dark:text-white"
                              >
                                <option value="student">student</option>
                                <option value="staff">staff</option>
                                <option value="admin">admin</option>
                              </select>
                            </td>
                            <td className="px-3 py-3">
                              <StatusBadge
                                status={account.is_active ? 'Approved' : 'Rejected'}
                                size="sm"
                              />
                              <span className="ml-2 text-xs text-slate-500 dark:text-slate-400">
                                {account.is_active ? 'Active' : 'Inactive'}
                              </span>
                            </td>
                            <td className="px-3 py-3 text-right">
                              <Button
                                size="sm"
                                variant={account.is_active ? 'danger' : 'secondary'}
                                leftIcon={<UserCheck className="h-3.5 w-3.5" />}
                                onClick={() =>
                                  setUserConfirm({
                                    target: account,
                                    action: 'toggle_active',
                                  })
                                }
                              >
                                {account.is_active ? 'Deactivate' : 'Activate'}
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

            {/* TAB 6: CATEGORIES & LOCATIONS */}
            {activeTab === 'taxonomy' && (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {/* Categories */}
                <Card padding="md" className="space-y-4">
                  <div className="flex items-center gap-2">
                    <FolderTree className="h-5 w-5 text-[#3B82F6]" />
                    <h3 className="font-display text-base font-bold text-[#0A192F] dark:text-white">
                      Item Categories
                    </h3>
                  </div>

                  <form onSubmit={handleCreateCategory} className="space-y-2.5">
                    <input
                      type="text"
                      required
                      value={newCategoryName}
                      onChange={(e) => setNewCategoryName(e.target.value)}
                      placeholder="New category name (e.g. Electronics)"
                      className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-[#1E3A5F] dark:bg-[#0A192F] dark:text-white"
                    />
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newCategoryDesc}
                        onChange={(e) => setNewCategoryDesc(e.target.value)}
                        placeholder="Short description (optional)"
                        className="h-10 flex-1 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-[#1E3A5F] dark:bg-[#0A192F] dark:text-white"
                      />
                      <Button
                        type="submit"
                        size="md"
                        loading={creatingCategory}
                        leftIcon={<Plus className="h-4 w-4" />}
                      >
                        Add
                      </Button>
                    </div>
                  </form>

                  <div className="divide-y divide-slate-100 dark:divide-[#1E3A5F]">
                    {categories.map((cat) => (
                      <div key={cat.id} className="flex items-center justify-between py-2.5">
                        <div>
                          <p className="text-sm font-semibold text-[#0A192F] dark:text-white">
                            {cat.name}
                          </p>
                          {cat.description && (
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {cat.description}
                            </p>
                          )}
                        </div>
                        <Button
                          size="sm"
                          variant={cat.is_active ? 'outline' : 'secondary'}
                          onClick={() => void handleToggleCategory(cat)}
                        >
                          {cat.is_active ? 'Deactivate' : 'Activate'}
                        </Button>
                      </div>
                    ))}
                  </div>
                </Card>

                {/* Campus Locations */}
                <Card padding="md" className="space-y-4">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-5 w-5 text-[#3B82F6]" />
                    <h3 className="font-display text-base font-bold text-[#0A192F] dark:text-white">
                      Campus Locations
                    </h3>
                  </div>

                  <form onSubmit={handleCreateLocation} className="space-y-2.5">
                    <input
                      type="text"
                      required
                      value={newLocationName}
                      onChange={(e) => setNewLocationName(e.target.value)}
                      placeholder="Location name (e.g. Central Library)"
                      className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-[#1E3A5F] dark:bg-[#0A192F] dark:text-white"
                    />
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newLocationCode}
                        onChange={(e) => setNewLocationCode(e.target.value)}
                        placeholder="Building code"
                        className="h-10 w-32 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-[#1E3A5F] dark:bg-[#0A192F] dark:text-white"
                      />
                      <input
                        type="text"
                        value={newLocationZone}
                        onChange={(e) => setNewLocationZone(e.target.value)}
                        placeholder="Campus zone"
                        className="h-10 flex-1 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-[#1E3A5F] dark:bg-[#0A192F] dark:text-white"
                      />
                      <Button
                        type="submit"
                        size="md"
                        loading={creatingLocation}
                        leftIcon={<Plus className="h-4 w-4" />}
                      >
                        Add
                      </Button>
                    </div>
                  </form>

                  <div className="divide-y divide-slate-100 dark:divide-[#1E3A5F]">
                    {locations.map((loc) => (
                      <div key={loc.id} className="flex items-center justify-between py-2.5">
                        <div>
                          <p className="text-sm font-semibold text-[#0A192F] dark:text-white">
                            {loc.name}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {[loc.building_code, loc.zone].filter(Boolean).join(' • ') ||
                              'Campus Zone'}
                          </p>
                        </div>
                        <Button
                          size="sm"
                          variant={loc.is_active ? 'outline' : 'secondary'}
                          onClick={() => void handleToggleLocation(loc)}
                        >
                          {loc.is_active ? 'Deactivate' : 'Activate'}
                        </Button>
                      </div>
                    ))}
                  </div>
                </Card>
              </div>
            )}

            {/* TAB 7: NOTIFICATIONS, SUSPICIOUS REPORTS & AUDIT LOGS */}
            {activeTab === 'logs' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                  {/* Broadcast Notification */}
                  <Card padding="md" className="space-y-4">
                    <div className="flex items-center gap-2">
                      <Bell className="h-5 w-5 text-[#3B82F6]" />
                      <h3 className="font-display text-base font-bold text-[#0A192F] dark:text-white">
                        Send Broadcast Notification
                      </h3>
                    </div>
                    <form onSubmit={handleSendBroadcast} className="space-y-3">
                      <input
                        type="text"
                        required
                        value={broadcastTitle}
                        onChange={(e) => setBroadcastTitle(e.target.value)}
                        placeholder="Announcement title"
                        className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-[#1E3A5F] dark:bg-[#0A192F] dark:text-white"
                      />
                      <textarea
                        required
                        rows={3}
                        value={broadcastMessage}
                        onChange={(e) => setBroadcastMessage(e.target.value)}
                        placeholder="Message to campus users..."
                        className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm dark:border-[#1E3A5F] dark:bg-[#0A192F] dark:text-white"
                      />
                      <div className="flex items-center justify-between gap-3">
                        <select
                          value={broadcastRole}
                          onChange={(e) => setBroadcastRole(e.target.value as UserRole | 'all')}
                          className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-[#1E3A5F] dark:bg-[#0A192F] dark:text-white"
                        >
                          <option value="all">All Active Users</option>
                          <option value="student">Students Only</option>
                          <option value="staff">Staff Only</option>
                          <option value="admin">Admins Only</option>
                        </select>
                        <Button
                          type="submit"
                          loading={sendingBroadcast}
                          leftIcon={<Send className="h-4 w-4" />}
                        >
                          Send Broadcast
                        </Button>
                      </div>
                    </form>
                  </Card>

                  {/* Suspicious Reports */}
                  <Card padding="md" className="space-y-4">
                    <div className="flex items-center gap-2">
                      <ShieldAlert className="h-5 w-5 text-rose-500" />
                      <h3 className="font-display text-base font-bold text-[#0A192F] dark:text-white">
                        Suspicious Reports ({suspiciousReports.length})
                      </h3>
                    </div>
                    {suspiciousReports.length === 0 ? (
                      <EmptyState title="No suspicious reports flagged" />
                    ) : (
                      <div className="max-h-64 space-y-2.5 overflow-y-auto pr-1">
                        {suspiciousReports.map((rep) => (
                          <div
                            key={`${rep.reportType}-${rep.id}`}
                            className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50/50 p-3 dark:border-rose-500/30 dark:bg-rose-950/20"
                          >
                            <div>
                              <p className="text-sm font-semibold text-[#0A192F] dark:text-white">
                                [{rep.reportType}] {rep.item_name}
                              </p>
                              <p className="text-xs text-slate-600 dark:text-slate-300">
                                {rep.report_code} • {rep.admin_notes || 'Flagged for review'}
                              </p>
                            </div>
                            <StatusBadge status={rep.status} size="sm" />
                          </div>
                        ))}
                      </div>
                    )}
                  </Card>
                </div>

                {/* Activity Logs */}
                <Card padding="md" className="space-y-4">
                  <div className="flex items-center gap-2">
                    <History className="h-5 w-5 text-[#3B82F6]" />
                    <h3 className="font-display text-base font-bold text-[#0A192F] dark:text-white">
                      Activity & Security Audit Trail
                    </h3>
                  </div>
                  {activityLogs.length === 0 ? (
                    <EmptyState title="No activity logs recorded yet" />
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs sm:text-sm">
                        <thead className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-[#1E3A5F] dark:text-slate-400">
                          <tr>
                            <th className="px-3 py-2.5">Timestamp</th>
                            <th className="px-3 py-2.5">Actor</th>
                            <th className="px-3 py-2.5">Action</th>
                            <th className="px-3 py-2.5">Entity</th>
                            <th className="px-3 py-2.5">Details</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-[#1E3A5F]">
                          {activityLogs.map((log) => (
                            <tr key={log.id}>
                              <td className="px-3 py-2.5 whitespace-nowrap text-xs text-slate-500 dark:text-slate-400">
                                {new Date(log.created_at).toLocaleString()}
                              </td>
                              <td className="px-3 py-2.5 text-xs">
                                <span className="font-medium text-[#0A192F] dark:text-white">
                                  {log.actor?.full_name ?? 'System'}
                                </span>
                                {log.actor?.role && (
                                  <span className="ml-1.5 text-slate-500">({log.actor.role})</span>
                                )}
                              </td>
                              <td className="px-3 py-2.5 font-mono text-xs font-semibold text-[#3B82F6]">
                                {log.action}
                              </td>
                              <td className="px-3 py-2.5 text-xs text-slate-600 dark:text-slate-300">
                                {log.entity_type}
                              </td>
                              <td className="px-3 py-2.5 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                                {JSON.stringify(log.details)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </Card>
              </div>
            )}
          </>
        )}
      </PageTransition>

      {/* Report Status & Notes Modal */}
      <Modal
        open={Boolean(reportModal)}
        onClose={() => !savingReport && setReportModal(null)}
        title={
          reportModal
            ? `Update ${reportModal.item.report_code} → ${reportModal.nextStatus}`
            : ''
        }
        description={
          reportModal?.isSuspicious
            ? 'This report will be marked as suspicious.'
            : 'Add optional administrative notes for the audit trail.'
        }
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setReportModal(null)} disabled={savingReport}>
              Cancel
            </Button>
            <Button loading={savingReport} onClick={() => void handleConfirmReportUpdate()}>
              Save Update
            </Button>
          </div>
        }
      >
        <textarea
          rows={4}
          value={adminNotesInput}
          onChange={(e) => setAdminNotesInput(e.target.value)}
          placeholder="Admin notes (optional)..."
          className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm dark:border-[#1E3A5F] dark:bg-[#0A192F] dark:text-white"
        />
      </Modal>

      {/* Found Item Confidential Details Modal */}
      <Modal
        open={Boolean(inspectFoundItem)}
        onClose={() => setInspectFoundItem(null)}
        title={inspectFoundItem ? `${inspectFoundItem.item_name} (${inspectFoundItem.report_code})` : ''}
        description="Confidential finder & hidden identifying details (Admin/Staff only)."
      >
        {inspectFoundItem && (
          <div className="space-y-4 text-sm">
            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 dark:border-amber-500/30 dark:bg-amber-950/20">
              <p className="text-xs font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                Hidden Identifying Details
              </p>
              <p className="mt-1 text-slate-800 dark:text-slate-100">
                {inspectFoundItem.hidden_identifying_details || 'None provided.'}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-[#1E3A5F] dark:bg-[#0A192F]/60">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Finder Details
              </p>
              <p className="mt-1 text-slate-800 dark:text-slate-100">
                {inspectFoundItem.finder_details || 'None provided.'}
              </p>
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Storage Location: {inspectFoundItem.storage_location ?? 'Not assigned'} • Physically
              Verified: {inspectFoundItem.is_verified_physical ? 'Yes' : 'No'}
            </div>
          </div>
        )}
      </Modal>

      {/* Claim Verification Modal */}
      <Modal
        open={Boolean(reviewingClaim)}
        onClose={() => !savingClaim && setReviewingClaim(null)}
        size="lg"
        title={reviewingClaim ? `Verify Claim ${reviewingClaim.claim_code}` : ''}
        description="Compare claimant's proof against the item's hidden identifying details."
        footer={
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              variant="outline"
              disabled={savingClaim}
              onClick={() => void handleReviewClaim('Under Review')}
            >
              Mark Under Review
            </Button>
            <Button
              variant="danger"
              loading={savingClaim}
              onClick={() => void handleReviewClaim('Rejected')}
            >
              Reject Claim
            </Button>
            <Button
              variant="primary"
              loading={savingClaim}
              onClick={() => void handleReviewClaim('Approved')}
            >
              Approve Claim
            </Button>
          </div>
        }
      >
        {reviewingClaim && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-[#1E3A5F] dark:bg-[#0A192F]/60">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Claimant Proof
                </p>
                <p className="mt-1.5 text-sm text-[#0A192F] dark:text-slate-100">
                  {reviewingClaim.identifying_proof}
                </p>
              </div>
              <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 dark:border-amber-500/30 dark:bg-amber-950/20">
                <p className="text-xs font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                  Found Item Hidden Details
                </p>
                <p className="mt-1.5 text-sm text-[#0A192F] dark:text-slate-100">
                  {foundItemMap.get(reviewingClaim.found_item_id)?.hidden_identifying_details ||
                    'No hidden details recorded.'}
                </p>
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Review Notes
              </label>
              <textarea
                rows={3}
                value={reviewNotesInput}
                onChange={(e) => setReviewNotesInput(e.target.value)}
                placeholder="Explain approval or rejection decision..."
                className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm dark:border-[#1E3A5F] dark:bg-[#0A192F] dark:text-white"
              />
            </div>
          </div>
        )}
      </Modal>

      {/* User Role / Status Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(userConfirm)}
        onClose={() => setUserConfirm(null)}
        onConfirm={handleConfirmUserChange}
        loading={savingUser}
        variant={
          userConfirm?.action === 'toggle_active' && userConfirm.target.is_active
            ? 'danger'
            : 'primary'
        }
        title={
          userConfirm?.action === 'change_role'
            ? `Change Role to ${userConfirm.nextRole}?`
            : userConfirm?.target.is_active
              ? 'Deactivate User Account?'
              : 'Activate User Account?'
        }
        description={
          userConfirm?.action === 'change_role'
            ? `Update ${userConfirm.target.full_name}'s role from ${userConfirm.target.role} to ${userConfirm.nextRole}.`
            : `${
                userConfirm?.target.is_active ? 'Deactivating' : 'Activating'
              } ${userConfirm?.target.full_name} will immediately affect their portal access.`
        }
        confirmLabel="Confirm"
      />
    </DashboardLayout>
  );
}
