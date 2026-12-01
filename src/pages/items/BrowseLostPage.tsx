import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  MapPin,
  PackageSearch,
  Plus,
  RotateCcw,
  Search,
  Tag,
} from 'lucide-react';
import {
  fetchCampusLocations,
  fetchCategories,
  fetchLostItems,
  type ItemFilters,
} from '../../services/itemsService';
import type { CampusLocation, Category, LostItem } from '../../types/database';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { Card } from '../../components/ui/Card';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { SkeletonCard } from '../../components/ui/Skeleton';
import { EmptyState } from '../../components/ui/EmptyState';
import { ErrorState } from '../../components/ui/ErrorState';
import { PageTransition } from '../../components/ui/PageTransition';

type LostItemWithRelations = LostItem & {
  category?: Category | null;
  location?: CampusLocation | null;
};

const LOST_STATUS_OPTIONS = [
  'Pending',
  'Under Review',
  'Approved',
  'Matched',
  'Claimed',
  'Returned',
];

export function BrowseLostPage() {
  const [items, setItems] = useState<LostItemWithRelations[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [locations, setLocations] = useState<CampusLocation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [locationId, setLocationId] = useState('');
  const [status, setStatus] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([fetchCategories(), fetchCampusLocations()])
      .then(([cats, locs]) => {
        if (!active) return;
        setCategories(cats);
        setLocations(locs);
      })
      .catch(() => {
        // Filter metadata failure is handled gracefully
      });
    return () => {
      active = false;
    };
  }, []);

  const loadItems = useCallback(async () => {
    setLoading(true);
    setError(null);
    const filters: ItemFilters = {
      search: search || undefined,
      categoryId: categoryId || undefined,
      locationId: locationId || undefined,
      status: status || undefined,
      dateFrom: dateFrom || undefined,
      dateTo: dateTo || undefined,
    };

    try {
      const data = await fetchLostItems(filters);
      setItems(data as LostItemWithRelations[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load lost items.');
    } finally {
      setLoading(false);
    }
  }, [search, categoryId, locationId, status, dateFrom, dateTo]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadItems();
    }, 200);
    return () => window.clearTimeout(timer);
  }, [loadItems]);

  const hasActiveFilters = Boolean(
    search || categoryId || locationId || status || dateFrom || dateTo
  );

  const resetFilters = () => {
    setSearch('');
    setCategoryId('');
    setLocationId('');
    setStatus('');
    setDateFrom('');
    setDateTo('');
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 dark:bg-[#061020]">
      <Navbar />
      <main className="campus-grid-bg flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <PageTransition className="mx-auto max-w-7xl">
          <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="inline-flex items-center rounded-full bg-[#DBEAFE] px-3 py-1 text-xs font-semibold text-[#0A192F] dark:bg-[#1E3A5F] dark:text-[#60A5FA]">
                Public Lost Directory
              </span>
              <h1 className="font-display mt-3 text-3xl font-bold text-[#0A192F] dark:text-white">
                Browse Lost Items
              </h1>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Check items reported missing across campus. Found one of these? View details to help reconnect it.
              </p>
            </div>
            <Link
              to="/report/lost"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#0A192F] px-4 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#112240] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Report Lost Item
            </Link>
          </div>

          {/* Search & Filters */}
          <Card padding="md" className="mb-8">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
              <div className="sm:col-span-2">
                <label htmlFor="lost-search" className="sr-only">
                  Search lost items
                </label>
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="lost-search"
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search item name, description, or FIC-LOST code..."
                    className="h-10 w-full rounded-xl border border-slate-300 bg-white pr-3.5 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#3B82F6] focus:outline-none focus:ring-2 focus:ring-[#3B82F6]/20 dark:border-[#1E3A5F] dark:bg-[#0A192F] dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="lost-filter-category" className="sr-only">
                  Filter by category
                </label>
                <select
                  id="lost-filter-category"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-[#3B82F6] focus:outline-none dark:border-[#1E3A5F] dark:bg-[#0A192F] dark:text-white"
                >
                  <option value="">All Categories</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="lost-filter-location" className="sr-only">
                  Filter by location
                </label>
                <select
                  id="lost-filter-location"
                  value={locationId}
                  onChange={(e) => setLocationId(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-[#3B82F6] focus:outline-none dark:border-[#1E3A5F] dark:bg-[#0A192F] dark:text-white"
                >
                  <option value="">All Locations</option>
                  {locations.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="lost-filter-status" className="sr-only">
                  Filter by status
                </label>
                <select
                  id="lost-filter-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-[#3B82F6] focus:outline-none dark:border-[#1E3A5F] dark:bg-[#0A192F] dark:text-white"
                >
                  <option value="">All Statuses</option>
                  {LOST_STATUS_OPTIONS.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2">
                <input
                  id="lost-filter-date-from"
                  type="date"
                  aria-label="Date from"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-300 bg-white px-2.5 text-xs text-slate-900 focus:border-[#3B82F6] focus:outline-none dark:border-[#1E3A5F] dark:bg-[#0A192F] dark:text-white"
                />
                <input
                  id="lost-filter-date-to"
                  type="date"
                  aria-label="Date to"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-300 bg-white px-2.5 text-xs text-slate-900 focus:border-[#3B82F6] focus:outline-none dark:border-[#1E3A5F] dark:bg-[#0A192F] dark:text-white"
                />
              </div>
            </div>

            {hasActiveFilters && (
              <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 text-xs dark:border-[#1E3A5F]">
                <span className="text-slate-500 dark:text-slate-400">
                  Showing {items.length} matching {items.length === 1 ? 'item' : 'items'}
                </span>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 font-medium text-[#3B82F6] hover:underline dark:text-[#60A5FA]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Clear Filters
                </button>
              </div>
            )}
          </Card>

          {/* Content */}
          {loading ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <SkeletonCard key={i} />
              ))}
            </div>
          ) : error ? (
            <ErrorState message={error} onRetry={() => void loadItems()} />
          ) : items.length === 0 ? (
            <EmptyState
              icon={<PackageSearch className="h-6 w-6" />}
              title="No lost items match your search"
              description={
                hasActiveFilters
                  ? 'Try adjusting or clearing your search filters to see more reports.'
                  : 'No lost item reports have been posted yet.'
              }
              action={
                hasActiveFilters ? (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-[#0A192F] hover:bg-slate-50 dark:border-[#1E3A5F] dark:bg-[#112240] dark:text-white"
                  >
                    Reset Filters
                  </button>
                ) : undefined
              }
            />
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((item) => (
                <Card key={item.id} hover3d padding="none" className="flex flex-col overflow-hidden">
                  <div className="relative h-48 w-full bg-slate-100 dark:bg-[#0A192F]">
                    {item.photo_urls && item.photo_urls.length > 0 ? (
                      <img
                        src={item.photo_urls[0]}
                        alt={item.item_name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center text-slate-400 dark:text-slate-500">
                        <PackageSearch className="h-10 w-10" aria-hidden="true" />
                        <span className="mt-1.5 text-xs">No photo provided</span>
                      </div>
                    )}
                    <span className="absolute top-3 left-3 rounded-lg bg-[#0A192F]/85 px-2.5 py-1 font-mono text-xs font-semibold text-white backdrop-blur-sm">
                      {item.report_code}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-center justify-between gap-2">
                      <StatusBadge status={item.status} size="sm" />
                      <span className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                        <Tag className="h-3 w-3" aria-hidden="true" />
                        {item.category?.name ?? 'General'}
                      </span>
                    </div>

                    <h2 className="font-display mt-3 line-clamp-1 text-lg font-bold text-[#0A192F] dark:text-white">
                      {item.item_name}
                    </h2>

                    <p className="mt-1.5 line-clamp-2 text-sm text-slate-600 dark:text-slate-300">
                      {item.description}
                    </p>

                    <div className="mt-4 space-y-1.5 text-xs text-slate-500 dark:text-slate-400">
                      <div className="flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-[#3B82F6]" />
                        <span className="truncate">
                          {item.location?.name ?? 'Campus Location'}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 shrink-0 text-[#3B82F6]" />
                        <span>Last seen: {item.last_seen_date}</span>
                      </div>
                    </div>

                    <div className="mt-5 border-t border-slate-100 pt-4 dark:border-[#1E3A5F]">
                      <Link
                        to={`/items/lost/${item.id}`}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-100 px-4 py-2 text-sm font-medium text-[#0A192F] transition-colors hover:bg-[#DBEAFE] dark:bg-[#1E3A5F]/60 dark:text-white dark:hover:bg-[#3B82F6]"
                      >
                        View Details
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </PageTransition>
      </main>
      <Footer />
    </div>
  );
}

export default BrowseLostPage;
