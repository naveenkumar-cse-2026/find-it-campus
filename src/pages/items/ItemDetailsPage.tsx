import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Archive,
  ArrowLeft,
  Calendar,
  MapPin,
  PackageSearch,
  Palette,
  ShieldCheck,
  Tag,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  fetchFoundItemById,
  fetchLostItemById,
} from '../../services/itemsService';
import type {
  CampusLocation,
  Category,
  LostItem,
  PublicFoundItem,
} from '../../types/database';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Skeleton } from '../../components/ui/Skeleton';
import { EmptyState } from '../../components/ui/EmptyState';
import { ErrorState } from '../../components/ui/ErrorState';
import { PageTransition } from '../../components/ui/PageTransition';
import { SmartMatchesPanel } from '../../components/items/SmartMatchesPanel';
import { ClaimModal } from '../../components/claims/ClaimModal';

type ItemWithRelations = (LostItem | PublicFoundItem) & {
  category?: Category | null;
  location?: CampusLocation | null;
};

function isLostItem(item: ItemWithRelations, type?: string): item is LostItem & {
  category?: Category | null;
  location?: CampusLocation | null;
} {
  return type === 'lost' || 'last_seen_date' in item;
}

export function ItemDetailsPage() {
  const { type, id } = useParams<{ type: string; id: string }>();
  const { user } = useAuth();
  const [item, setItem] = useState<ItemWithRelations | null>(null);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [claimModalOpen, setClaimModalOpen] = useState(false);

  const normalizedType = type === 'found' ? 'found' : type === 'lost' ? 'lost' : null;

  const loadItem = useCallback(async () => {
    if (!id || !normalizedType) {
      setError('Invalid item link.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    setActivePhotoIndex(0);

    try {
      const data =
        normalizedType === 'lost'
          ? await fetchLostItemById(id)
          : await fetchFoundItemById(id, false);
      setItem(data as ItemWithRelations | null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load item details.');
    } finally {
      setLoading(false);
    }
  }, [id, normalizedType]);

  useEffect(() => {
    void loadItem();
  }, [loadItem]);

  const backLink = normalizedType === 'found' ? '/browse/found' : '/browse/lost';
  const backLabel =
    normalizedType === 'found' ? 'Back to Found Items' : 'Back to Lost Items';

  const canClaimFoundItem =
    normalizedType === 'found' &&
    Boolean(user) &&
    Boolean(item) &&
    (item?.status === 'Approved' || item?.status === 'Matched');

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 dark:bg-[#061020]">
      <Navbar />
      <main className="campus-grid-bg flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <PageTransition className="mx-auto max-w-5xl">
          <div className="mb-6">
            <Link
              to={backLink}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-[#0A192F] dark:text-slate-400 dark:hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              {backLabel}
            </Link>
          </div>

          {loading ? (
            <Card padding="lg">
              <div className="grid gap-8 lg:grid-cols-2">
                <Skeleton className="h-80 w-full rounded-2xl" />
                <div className="space-y-4">
                  <Skeleton className="h-6 w-32 rounded-full" />
                  <Skeleton className="h-8 w-3/4" />
                  <Skeleton className="h-24 w-full" />
                  <Skeleton className="h-12 w-full" />
                </div>
              </div>
            </Card>
          ) : error ? (
            <ErrorState message={error} onRetry={() => void loadItem()} />
          ) : !item || !normalizedType ? (
            <EmptyState
              icon={<PackageSearch className="h-6 w-6" />}
              title="Item report not found"
              description="This item report may have been removed or the link is no longer valid."
              action={
                <Link
                  to={backLink}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#0A192F] px-4 py-2 text-sm font-medium text-white dark:bg-[#3B82F6]"
                >
                  {backLabel}
                </Link>
              }
            />
          ) : (
            <div className="space-y-6">
              <Card padding="lg" className="shadow-md">
                <div className="grid gap-8 lg:grid-cols-2">
                  {/* Photo Gallery */}
                  <div>
                    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 dark:border-[#1E3A5F] dark:bg-[#0A192F]">
                      {item.photo_urls && item.photo_urls.length > 0 ? (
                        <img
                          src={item.photo_urls[activePhotoIndex] ?? item.photo_urls[0]}
                          alt={`${item.item_name} view ${activePhotoIndex + 1}`}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full flex-col items-center justify-center text-slate-400 dark:text-slate-500">
                          <PackageSearch className="h-12 w-12" aria-hidden="true" />
                          <span className="mt-2 text-sm">No photographs uploaded</span>
                        </div>
                      )}
                      <span className="absolute top-3 left-3 rounded-lg bg-[#0A192F]/85 px-3 py-1 font-mono text-xs font-semibold text-white backdrop-blur-sm">
                        {item.report_code}
                      </span>
                    </div>

                    {item.photo_urls && item.photo_urls.length > 1 && (
                      <div className="mt-3 flex gap-2.5 overflow-x-auto pb-1">
                        {item.photo_urls.map((url, idx) => (
                          <button
                            key={url}
                            type="button"
                            onClick={() => setActivePhotoIndex(idx)}
                            aria-label={`View photo ${idx + 1}`}
                            className={`h-16 w-20 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                              idx === activePhotoIndex
                                ? 'border-[#3B82F6] ring-2 ring-[#3B82F6]/30'
                                : 'border-transparent opacity-70 hover:opacity-100'
                            }`}
                          >
                            <img
                              src={url}
                              alt={`Thumbnail ${idx + 1}`}
                              className="h-full w-full object-cover"
                            />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Metadata */}
                  <div className="flex flex-col">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <StatusBadge status={item.status} />
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700 dark:bg-[#1E3A5F] dark:text-slate-200">
                        <Tag className="h-3.5 w-3.5 text-[#3B82F6]" />
                        {item.category?.name ?? 'General'}
                      </span>
                    </div>

                    <h1 className="font-display mt-4 text-2xl font-bold text-[#0A192F] sm:text-3xl dark:text-white">
                      {item.item_name}
                    </h1>

                    <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                      {item.description}
                    </p>

                    <dl className="mt-6 grid gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 text-sm sm:grid-cols-2 dark:border-[#1E3A5F] dark:bg-[#0A192F]/60">
                      <div className="flex items-start gap-2.5">
                        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#3B82F6]" />
                        <div>
                          <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
                            Campus Location
                          </dt>
                          <dd className="font-medium text-slate-900 dark:text-white">
                            {item.location?.name ?? 'Not specified'}
                          </dd>
                        </div>
                      </div>

                      <div className="flex items-start gap-2.5">
                        <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-[#3B82F6]" />
                        <div>
                          <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
                            {isLostItem(item, normalizedType)
                              ? 'Last Seen Date'
                              : 'Found Date'}
                          </dt>
                          <dd className="font-medium text-slate-900 dark:text-white">
                            {isLostItem(item, normalizedType)
                              ? item.last_seen_date
                              : item.found_date}
                          </dd>
                        </div>
                      </div>

                      <div className="flex items-start gap-2.5">
                        <Palette className="mt-0.5 h-4 w-4 shrink-0 text-[#3B82F6]" />
                        <div>
                          <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
                            Primary Color
                          </dt>
                          <dd className="font-medium text-slate-900 dark:text-white">
                            {item.item_color || 'Not specified'}
                          </dd>
                        </div>
                      </div>

                      {!isLostItem(item, normalizedType) && item.storage_location && (
                        <div className="flex items-start gap-2.5">
                          <Archive className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                          <div>
                            <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
                              Current Storage Desk
                            </dt>
                            <dd className="font-medium text-slate-900 dark:text-white">
                              {item.storage_location}
                            </dd>
                          </div>
                        </div>
                      )}
                    </dl>

                    {isLostItem(item, normalizedType) && item.identifying_details && (
                      <div className="mt-4 rounded-xl border border-slate-200 bg-white p-3.5 text-xs text-slate-600 dark:border-[#1E3A5F] dark:bg-[#0A192F] dark:text-slate-300">
                        <span className="font-semibold text-slate-800 dark:text-slate-100">
                          Identifying Notes:{' '}
                        </span>
                        {item.identifying_details}
                      </div>
                    )}

                    {canClaimFoundItem && (
                      <div className="mt-6">
                        <Button
                          size="lg"
                          fullWidth
                          leftIcon={<ShieldCheck className="h-4 w-4" />}
                          onClick={() => setClaimModalOpen(true)}
                        >
                          Claim This Item
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </Card>

              <SmartMatchesPanel
                type={normalizedType}
                item={item}
                onClaimSuccess={() => void loadItem()}
              />

              {normalizedType === 'found' && !isLostItem(item, normalizedType) && (
                <ClaimModal
                  isOpen={claimModalOpen}
                  onClose={() => setClaimModalOpen(false)}
                  foundItem={item}
                  onSuccess={() => void loadItem()}
                />
              )}
            </div>
          )}
        </PageTransition>
      </main>
      <Footer />
    </div>
  );
}

export default ItemDetailsPage;
