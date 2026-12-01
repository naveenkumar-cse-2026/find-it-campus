import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  ClipboardCheck,
  FilePlus2,
  LayoutDashboard,
  PackageCheck,
  PackageSearch,
  Search,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { fetchStudentDashboardData } from '../../services/itemsService';
import type {
  CampusLocation,
  Category,
  FoundItem,
  ItemClaim,
  LostItem,
} from '../../types/database';
import {
  DashboardLayout,
  type DashboardNavItem,
} from '../../components/layout/DashboardLayout';
import { Card } from '../../components/ui/Card';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Skeleton } from '../../components/ui/Skeleton';
import { EmptyState } from '../../components/ui/EmptyState';
import { ErrorState } from '../../components/ui/ErrorState';

type DashboardTab = 'overview' | 'lost' | 'found' | 'claims' | 'returned';

type LostWithRelations = LostItem & {
  category?: Category | null;
  location?: CampusLocation | null;
};

type FoundWithRelations = FoundItem & {
  category?: Category | null;
  location?: CampusLocation | null;
};

export const STUDENT_NAV_ITEMS: DashboardNavItem[] = [
  {
    label: 'Overview',
    to: '/student',
    icon: <LayoutDashboard className="h-4 w-4" />,
    end: true,
  },
  {
    label: 'Report Lost Item',
    to: '/report/lost',
    icon: <FilePlus2 className="h-4 w-4" />,
  },
  {
    label: 'Report Found Item',
    to: '/report/found',
    icon: <PackageCheck className="h-4 w-4" />,
  },
  {
    label: 'Browse Found',
    to: '/browse/found',
    icon: <Search className="h-4 w-4" />,
  },
  {
    label: 'My Claims',
    to: '/claims',
    icon: <ClipboardCheck className="h-4 w-4" />,
  },
  {
    label: 'Notifications',
    to: '/notifications',
    icon: <Bell className="h-4 w-4" />,
  },
  {
    label: 'Profile Settings',
    to: '/profile',
    icon: <UserIcon className="h-4 w-4" />,
  },
];

export function StudentDashboardPage() {
  const { user, profile } = useAuth();
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [lostItems, setLostItems] = useState<LostWithRelations[]>([]);
  const [foundItems, setFoundItems] = useState<FoundWithRelations[]>([]);
  const [claims, setClaims] = useState<ItemClaim[]>([]);
  const [returnedItems, setReturnedItems] = useState<LostWithRelations[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchStudentDashboardData(user.id);
      setLostItems(data.lostItems as LostWithRelations[]);
      setFoundItems(data.foundItems as FoundWithRelations[]);
      setClaims(data.claims);
      setReturnedItems(data.returnedItems as LostWithRelations[]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load dashboard data.'
      );
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const activeClaimsCount = claims.filter(
    (c) => c.status === 'Pending' || c.status === 'Under Review' || c.status === 'Approved'
  ).length;

  const stats = [
    {
      label: 'Total Lost Reports',
      value: lostItems.length,
      icon: PackageSearch,
      accent: 'text-[#3B82F6] bg-[#DBEAFE] dark:bg-[#1E3A5F] dark:text-[#60A5FA]',
    },
    {
      label: 'Total Found Reports',
      value: foundItems.length,
      icon: PackageCheck,
      accent: 'text-emerald-600 bg-emerald-100 dark:bg-emerald-500/20 dark:text-emerald-400',
    },
    {
      label: 'Active Claims',
      value: activeClaimsCount,
      icon: ClipboardCheck,
      accent: 'text-amber-600 bg-amber-100 dark:bg-amber-500/20 dark:text-amber-400',
    },
    {
      label: 'Returned Items',
      value: returnedItems.length,
      icon: CheckCircle2,
      accent: 'text-indigo-600 bg-indigo-100 dark:bg-indigo-500/20 dark:text-indigo-400',
    },
  ];

  const tabs: { id: DashboardTab; label: string; count?: number }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'lost', label: 'My Lost Reports', count: lostItems.length },
    { id: 'found', label: 'My Found Reports', count: foundItems.length },
    { id: 'claims', label: 'My Claims', count: claims.length },
    { id: 'returned', label: 'Returned Items', count: returnedItems.length },
  ];

  return (
    <DashboardLayout
      title={`Welcome back, ${profile?.full_name?.split(' ')[0] ?? 'Student'}`}
      subtitle="Track your lost and found reports, active claims, and item recovery status."
      roleLabel="Student Portal"
      navItems={STUDENT_NAV_ITEMS}
      actions={
        <div className="flex flex-wrap gap-2">
          <Link
            to="/report/lost"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#0A192F] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#112240] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB]"
          >
            Report Lost Item
          </Link>
          <Link
            to="/report/found"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-[#0A192F] transition-colors hover:bg-slate-50 dark:border-[#1E3A5F] dark:bg-[#112240] dark:text-white dark:hover:bg-[#1E3A5F]"
          >
            Report Found Item
          </Link>
        </div>
      }
    >
      {/* Quick Actions */}
      <div className="mb-6 flex flex-wrap gap-3">
        <Link
          to="/report/lost"
          className="inline-flex items-center gap-2 rounded-xl bg-[#0A192F] px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#112240] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB]"
        >
          <FilePlus2 className="h-4 w-4" />
          Report Lost Item
        </Link>
        <Link
          to="/report/found"
          className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-[#0A192F] transition-colors hover:bg-slate-50 dark:border-[#1E3A5F] dark:bg-[#112240] dark:text-white dark:hover:bg-[#1E3A5F]"
        >
          <PackageCheck className="h-4 w-4" />
          Report Found Item
        </Link>
        <Link
          to="/browse/found"
          className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-[#0A192F] transition-colors hover:bg-slate-50 dark:border-[#1E3A5F] dark:bg-[#112240] dark:text-white dark:hover:bg-[#1E3A5F]"
        >
          <Search className="h-4 w-4" />
          Browse Found Items
        </Link>
      </div>

      {/* Stat Cards */}
      <div className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat, idx) => {
          const Icon = stat.icon;
          return (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: idx * 0.05 }}
            >
              <Card hover3d padding="md">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {stat.label}
                    </p>
                    {loading ? (
                      <Skeleton className="mt-2 h-8 w-14" />
                    ) : (
                      <p className="font-display mt-1 text-3xl font-bold text-[#0A192F] dark:text-white">
                        {stat.value}
                      </p>
                    )}
                  </div>
                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-xl ${stat.accent}`}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                </div>
              </Card>
            </motion.div>
          );
        })}
      </div>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Dashboard sections"
        className="mb-6 flex gap-2 overflow-x-auto border-b border-slate-200 pb-3 dark:border-[#1E3A5F]"
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-[#0A192F] text-white dark:bg-[#3B82F6]'
                  : 'bg-white text-slate-600 hover:bg-slate-100 dark:bg-[#112240] dark:text-slate-300 dark:hover:bg-[#1E3A5F]'
              }`}
            >
              <span>{tab.label}</span>
              {typeof tab.count === 'number' && (
                <span
                  className={`rounded-full px-2 py-0.5 text-xs ${
                    isActive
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

      {/* Tab Content */}
      {error ? (
        <ErrorState message={error} onRetry={() => void loadData()} />
      ) : loading ? (
        <Card padding="md" className="space-y-3">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </Card>
      ) : (
        <div className="space-y-6">
          {(activeTab === 'overview' || activeTab === 'lost') && (
            <Card padding="md">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-[#0A192F] dark:text-white">
                  My Lost Reports
                </h2>
                <Link
                  to="/report/lost"
                  className="text-xs font-semibold text-[#3B82F6] hover:underline dark:text-[#60A5FA]"
                >
                  + New Report
                </Link>
              </div>
              {lostItems.length === 0 ? (
                <EmptyState
                  title="No lost item reports yet"
                  description="If you misplace something on campus, log a lost item report to start matching."
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-[#1E3A5F] dark:text-slate-400">
                        <th className="py-3 pr-4">Code</th>
                        <th className="py-3 pr-4">Item</th>
                        <th className="py-3 pr-4">Location</th>
                        <th className="py-3 pr-4">Last Seen</th>
                        <th className="py-3 pr-4">Status</th>
                        <th className="py-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-[#1E3A5F]">
                      {lostItems.map((item) => (
                        <tr key={item.id}>
                          <td className="py-3 pr-4 font-mono text-xs font-semibold text-[#0A192F] dark:text-[#60A5FA]">
                            {item.report_code}
                          </td>
                          <td className="py-3 pr-4 font-medium text-slate-900 dark:text-white">
                            {item.item_name}
                          </td>
                          <td className="py-3 pr-4 text-slate-600 dark:text-slate-300">
                            {item.location?.name ?? 'Campus'}
                          </td>
                          <td className="py-3 pr-4 text-slate-600 dark:text-slate-300">
                            {item.last_seen_date}
                          </td>
                          <td className="py-3 pr-4">
                            <StatusBadge status={item.status} size="sm" />
                          </td>
                          <td className="py-3 text-right">
                            <Link
                              to={`/items/lost/${item.id}`}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-[#3B82F6] hover:underline dark:text-[#60A5FA]"
                            >
                              Details <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          )}

          {(activeTab === 'overview' || activeTab === 'found') && (
            <Card padding="md">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-[#0A192F] dark:text-white">
                  My Found Reports
                </h2>
                <Link
                  to="/report/found"
                  className="text-xs font-semibold text-[#3B82F6] hover:underline dark:text-[#60A5FA]"
                >
                  + Log Found Item
                </Link>
              </div>
              {foundItems.length === 0 ? (
                <EmptyState
                  title="No found item reports yet"
                  description="Found someone else's belongings? Log them here so they can be returned."
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-[#1E3A5F] dark:text-slate-400">
                        <th className="py-3 pr-4">Code</th>
                        <th className="py-3 pr-4">Item</th>
                        <th className="py-3 pr-4">Location</th>
                        <th className="py-3 pr-4">Found Date</th>
                        <th className="py-3 pr-4">Status</th>
                        <th className="py-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-[#1E3A5F]">
                      {foundItems.map((item) => (
                        <tr key={item.id}>
                          <td className="py-3 pr-4 font-mono text-xs font-semibold text-[#0A192F] dark:text-[#60A5FA]">
                            {item.report_code}
                          </td>
                          <td className="py-3 pr-4 font-medium text-slate-900 dark:text-white">
                            {item.item_name}
                          </td>
                          <td className="py-3 pr-4 text-slate-600 dark:text-slate-300">
                            {item.location?.name ?? 'Campus'}
                          </td>
                          <td className="py-3 pr-4 text-slate-600 dark:text-slate-300">
                            {item.found_date}
                          </td>
                          <td className="py-3 pr-4">
                            <StatusBadge status={item.status} size="sm" />
                          </td>
                          <td className="py-3 text-right">
                            <Link
                              to={`/items/found/${item.id}`}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-[#3B82F6] hover:underline dark:text-[#60A5FA]"
                            >
                              Details <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          )}

          {activeTab === 'claims' && (
            <Card padding="md">
              <h2 className="font-display mb-4 text-lg font-bold text-[#0A192F] dark:text-white">
                My Claims
              </h2>
              {claims.length === 0 ? (
                <EmptyState
                  title="No claims submitted yet"
                  description="Browse the Found Items gallery and submit an ownership claim when you spot your item."
                  action={
                    <Link
                      to="/browse/found"
                      className="inline-flex items-center gap-2 rounded-xl bg-[#0A192F] px-4 py-2 text-sm font-medium text-white dark:bg-[#3B82F6]"
                    >
                      Browse Found Items
                    </Link>
                  }
                />
              ) : (
                <div className="space-y-3">
                  {claims.map((claim) => (
                    <div
                      key={claim.id}
                      className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center dark:border-[#1E3A5F]"
                    >
                      <div>
                        <p className="font-mono text-xs font-semibold text-[#3B82F6] dark:text-[#60A5FA]">
                          {claim.claim_code}
                        </p>
                        <p className="mt-1 text-sm text-slate-700 dark:text-slate-200">
                          {claim.identifying_proof}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <StatusBadge status={claim.status} size="sm" />
                        <Link
                          to={`/items/found/${claim.found_item_id}`}
                          className="text-xs font-semibold text-[#3B82F6] hover:underline dark:text-[#60A5FA]"
                        >
                          View Item
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}

          {activeTab === 'returned' && (
            <Card padding="md">
              <h2 className="font-display mb-4 text-lg font-bold text-[#0A192F] dark:text-white">
                Returned Items
              </h2>
              {returnedItems.length === 0 ? (
                <EmptyState
                  title="No returned items yet"
                  description="Items that have been verified and handed back to you will appear here."
                />
              ) : (
                <div className="space-y-3">
                  {returnedItems.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between rounded-xl border border-slate-200 p-4 dark:border-[#1E3A5F]"
                    >
                      <div>
                        <p className="font-mono text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                          {item.report_code}
                        </p>
                        <p className="font-medium text-slate-900 dark:text-white">
                          {item.item_name}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <StatusBadge status={item.status} size="sm" />
                        <Link
                          to={`/items/lost/${item.id}`}
                          className="text-xs font-semibold text-[#3B82F6] hover:underline dark:text-[#60A5FA]"
                        >
                          Details
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}
        </div>
      )}
    </DashboardLayout>
  );
}

export default StudentDashboardPage;
