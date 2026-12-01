export type ReportStatus =
  | 'Pending'
  | 'Under Review'
  | 'Approved'
  | 'Matched'
  | 'Claimed'
  | 'Rejected'
  | 'Returned'
  | 'Closed';

export type ClaimStatus =
  | 'Pending'
  | 'Under Review'
  | 'Approved'
  | 'Verified'
  | 'Rejected'
  | 'Completed'
  | 'Cancelled';

export type AnyStatus = ReportStatus | ClaimStatus | string;

interface StatusBadgeProps {
  status: AnyStatus;
  size?: 'sm' | 'md';
  showDot?: boolean;
  className?: string;
}

interface StatusStyle {
  label: string;
  badge: string;
  dot: string;
}

const STATUS_MAP: Record<string, StatusStyle> = {
  pending: {
    label: 'Pending',
    badge:
      'bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/25',
    dot: 'bg-amber-500 dark:bg-amber-400',
  },
  under_review: {
    label: 'Under Review',
    badge:
      'bg-sky-50 text-sky-700 ring-sky-600/20 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-400/25',
    dot: 'bg-sky-500 dark:bg-sky-400',
  },
  approved: {
    label: 'Approved',
    badge:
      'bg-blue-50 text-blue-700 ring-blue-600/20 dark:bg-[#3B82F6]/15 dark:text-[#60A5FA] dark:ring-[#60A5FA]/30',
    dot: 'bg-[#3B82F6] dark:bg-[#60A5FA]',
  },
  matched: {
    label: 'Matched',
    badge:
      'bg-indigo-50 text-indigo-700 ring-indigo-600/20 dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-indigo-400/25',
    dot: 'bg-indigo-500 dark:bg-indigo-400',
  },
  claimed: {
    label: 'Claimed',
    badge:
      'bg-violet-50 text-violet-700 ring-violet-600/20 dark:bg-violet-500/15 dark:text-violet-300 dark:ring-violet-400/25',
    dot: 'bg-violet-500 dark:bg-violet-400',
  },
  verified: {
    label: 'Verified',
    badge:
      'bg-teal-50 text-teal-700 ring-teal-600/20 dark:bg-teal-500/15 dark:text-teal-300 dark:ring-teal-400/25',
    dot: 'bg-teal-500 dark:bg-teal-400',
  },
  rejected: {
    label: 'Rejected',
    badge:
      'bg-rose-50 text-rose-700 ring-rose-600/20 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-400/25',
    dot: 'bg-rose-500 dark:bg-rose-400',
  },
  returned: {
    label: 'Returned',
    badge:
      'bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/25',
    dot: 'bg-emerald-500 dark:bg-emerald-400',
  },
  completed: {
    label: 'Completed',
    badge:
      'bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/25',
    dot: 'bg-emerald-500 dark:bg-emerald-400',
  },
  closed: {
    label: 'Closed',
    badge:
      'bg-slate-100 text-slate-700 ring-slate-500/20 dark:bg-slate-700/40 dark:text-slate-300 dark:ring-slate-500/30',
    dot: 'bg-slate-500 dark:bg-slate-400',
  },
  cancelled: {
    label: 'Cancelled',
    badge:
      'bg-slate-100 text-slate-600 ring-slate-500/20 dark:bg-slate-700/40 dark:text-slate-400 dark:ring-slate-500/30',
    dot: 'bg-slate-400',
  },
};

function normalizeStatusKey(status: string): string {
  return status.trim().toLowerCase().replace(/[\s-]+/g, '_');
}

export function StatusBadge({
  status,
  size = 'sm',
  showDot = true,
  className = '',
}: StatusBadgeProps) {
  const key = normalizeStatusKey(status);
  const style = STATUS_MAP[key] ?? {
    label: status,
    badge:
      'bg-slate-100 text-slate-700 ring-slate-500/20 dark:bg-slate-700/40 dark:text-slate-300 dark:ring-slate-500/30',
    dot: 'bg-slate-500',
  };

  const sizeClass =
    size === 'sm' ? 'px-2.5 py-0.5 text-xs gap-1.5' : 'px-3 py-1 text-xs sm:text-sm gap-2';

  return (
    <span
      className={`inline-flex items-center rounded-full font-medium ring-1 ring-inset ${style.badge} ${sizeClass} ${className}`}
    >
      {showDot && <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} aria-hidden="true" />}
      <span>{style.label}</span>
    </span>
  );
}
