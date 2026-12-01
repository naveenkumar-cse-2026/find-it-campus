import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Calendar,
  MapPin,
  PackageSearch,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { fetchMatchesForItem } from '../../services/claimsService';
import type { ComputedMatch } from '../../services/matchingEngine';
import type { LostItem, PublicFoundItem } from '../../types/database';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Skeleton } from '../ui/Skeleton';
import { EmptyState } from '../ui/EmptyState';
import { ErrorState } from '../ui/ErrorState';
import { ClaimModal } from '../claims/ClaimModal';

export interface SmartMatchesPanelProps {
  type: 'lost' | 'found';
  item: LostItem | PublicFoundItem;
  onClaimSuccess?: () => void;
}

function getScoreBadgeClasses(score: number): {
  badge: string;
  bar: string;
} {
  if (score >= 75) {
    return {
      badge:
        'bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/20 dark:text-emerald-300',
      bar: 'bg-emerald-500',
    };
  }
  if (score >= 50) {
    return {
      badge:
        'bg-blue-50 text-blue-700 ring-blue-600/20 dark:bg-[#3B82F6]/20 dark:text-[#60A5FA]',
      bar: 'bg-[#3B82F6]',
    };
  }
  return {
    badge:
      'bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-500/20 dark:text-amber-300',
    bar: 'bg-amber-500',
  };
}

export function SmartMatchesPanel({
  type,
  item,
  onClaimSuccess,
}: SmartMatchesPanelProps) {
  const { user } = useAuth();
  const [matches, setMatches] = useState<ComputedMatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [claimTarget, setClaimTarget] = useState<PublicFoundItem | null>(null);

  const loadMatches = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const results = await fetchMatchesForItem(type, item);
      setMatches(results);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to compute smart matches.'
      );
    } finally {
      setLoading(false);
    }
  }, [type, item]);

  useEffect(() => {
    void loadMatches();
  }, [loadMatches]);

  return (
    <Card padding="lg" id="smart-matches-claims">
      <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#DBEAFE] text-[#3B82F6] dark:bg-[#1E3A5F] dark:text-[#60A5FA]">
            <Sparkles className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-[#0A192F] dark:text-white">
              Smart Matches &amp; Claim Request
            </h2>
            <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
              {type === 'lost'
                ? 'Potential found items matching your lost report characteristics.'
                : 'Lost item reports across campus that closely match this found item.'}
            </p>
          </div>
        </div>
        <div className="inline-flex items-center gap-1.5 self-start rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600 dark:border-[#1E3A5F] dark:bg-[#0A192F] dark:text-slate-300">
          <ShieldCheck className="h-4 w-4 text-[#3B82F6]" />
          Intelligent Matching
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-28 w-full rounded-xl" />
          <Skeleton className="h-28 w-full rounded-xl" />
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadMatches()} />
      ) : matches.length === 0 ? (
        <EmptyState
          icon={<PackageSearch className="h-6 w-6" />}
          title="No matching items found yet — we'll notify you when a match appears"
          description="Our matching engine checks category, color, keywords, campus location, and dates against verified campus reports."
        />
      ) : (
        <div className="space-y-4">
          {matches.map((match, idx) => {
            const target = type === 'lost' ? match.foundItem : match.lostItem;
            if (!target) return null;

            const targetType = type === 'lost' ? 'found' : 'lost';
            const targetDate =
              'found_date' in target ? target.found_date : target.last_seen_date;
            const scoreStyle = getScoreBadgeClasses(match.score);

            const claimableFoundItem =
              type === 'lost'
                ? (match.foundItem as PublicFoundItem | undefined)
                : (item as PublicFoundItem);

            const canClaim =
              Boolean(user) &&
              Boolean(claimableFoundItem) &&
              (claimableFoundItem?.status === 'Approved' ||
                claimableFoundItem?.status === 'Matched');

            return (
              <div
                key={target.id}
                className="flex flex-col gap-4 rounded-2xl border border-slate-200/90 bg-slate-50/60 p-4 sm:flex-row sm:items-center dark:border-[#1E3A5F] dark:bg-[#0A192F]/50"
              >
                {/* Thumbnail */}
                <div className="h-20 w-24 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-[#1E3A5F] dark:bg-[#112240]">
                  {target.photo_urls && target.photo_urls.length > 0 ? (
                    <img
                      src={target.photo_urls[0]}
                      alt={target.item_name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-slate-400">
                      <PackageSearch className="h-6 w-6" />
                    </div>
                  )}
                </div>

                {/* Details */}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-[#3B82F6] dark:text-[#60A5FA]">
                      {target.report_code}
                    </span>
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${scoreStyle.badge}`}
                    >
                      {match.score}% Match
                    </span>
                  </div>

                  <h3 className="font-display mt-1 truncate text-base font-bold text-[#0A192F] dark:text-white">
                    {target.item_name}
                  </h3>

                  {/* Animated Progress Bar */}
                  <div className="mt-2 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-slate-200 dark:bg-[#1E3A5F]">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(100, match.score)}%` }}
                      transition={{ duration: 0.5, delay: idx * 0.05 }}
                      className={`h-full rounded-full ${scoreStyle.bar}`}
                    />
                  </div>

                  <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-[#3B82F6]" />
                      {target.location?.name ?? 'Campus Location'}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-[#3B82F6]" />
                      {targetDate}
                    </span>
                  </div>

                  {match.characteristics.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {match.characteristics.map((char) => (
                        <span
                          key={char}
                          className="rounded-md bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 ring-1 ring-slate-200 dark:bg-[#112240] dark:text-slate-300 dark:ring-[#1E3A5F]"
                        >
                          {char}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="flex shrink-0 flex-col gap-2 sm:items-end">
                  <Link
                    to={`/items/${targetType}/${target.id}`}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#0A192F] transition-colors hover:bg-slate-50 dark:border-[#1E3A5F] dark:bg-[#112240] dark:text-white dark:hover:bg-[#1E3A5F]"
                  >
                    View Item Details
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>

                  {canClaim && claimableFoundItem && (
                    <Button
                      size="sm"
                      onClick={() => setClaimTarget(claimableFoundItem)}
                    >
                      Submit Claim Request
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {claimTarget && (
        <ClaimModal
          isOpen={Boolean(claimTarget)}
          onClose={() => setClaimTarget(null)}
          foundItem={claimTarget}
          defaultLostItemId={type === 'lost' ? item.id : null}
          onSuccess={() => {
            onClaimSuccess?.();
            void loadMatches();
          }}
        />
      )}
    </Card>
  );
}

export default SmartMatchesPanel;
