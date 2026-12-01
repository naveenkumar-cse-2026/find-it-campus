import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  Check,
  CheckCheck,
  ClipboardCheck,
  Info,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  subscribeToNotifications,
} from '../../services/notificationsService';
import type { Notification, NotificationType } from '../../types/database';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Skeleton } from '../../components/ui/Skeleton';
import { EmptyState } from '../../components/ui/EmptyState';
import { ErrorState } from '../../components/ui/ErrorState';
import { STUDENT_NAV_ITEMS } from '../student/StudentDashboardPage';

const TYPE_META: Record<
  NotificationType,
  { icon: typeof Bell; classes: string; label: string }
> = {
  match: {
    icon: Sparkles,
    classes:
      'bg-indigo-100 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-300',
    label: 'Smart Match',
  },
  claim: {
    icon: ClipboardCheck,
    classes:
      'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-300',
    label: 'Claim Update',
  },
  status: {
    icon: Bell,
    classes: 'bg-blue-100 text-[#3B82F6] dark:bg-[#3B82F6]/20 dark:text-[#60A5FA]',
    label: 'Status Change',
  },
  system: {
    icon: ShieldAlert,
    classes:
      'bg-amber-100 text-amber-600 dark:bg-amber-500/20 dark:text-amber-300',
    label: 'System',
  },
  info: {
    icon: Info,
    classes:
      'bg-slate-100 text-slate-600 dark:bg-[#1E3A5F] dark:text-slate-300',
    label: 'Notice',
  },
};

function formatRelativeTime(isoDate: string): string {
  const timestamp = new Date(isoDate).getTime();
  if (Number.isNaN(timestamp)) return '';
  const diffSeconds = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));

  if (diffSeconds < 60) return 'Just now';
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;

  return new Date(isoDate).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function getEntityLink(notification: Notification): string | null {
  if (!notification.related_entity_type || !notification.related_entity_id) {
    return null;
  }
  switch (notification.related_entity_type) {
    case 'lost_item':
      return `/items/lost/${notification.related_entity_id}`;
    case 'found_item':
      return `/items/found/${notification.related_entity_id}`;
    case 'item_claim':
      return '/claims';
    default:
      return null;
  }
}

export function NotificationsPage() {
  const { user, profile } = useAuth();
  const { toast } = useToast();

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState(false);

  const loadNotifications = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchNotifications(user.id);
      setNotifications(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load notifications.'
      );
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  useEffect(() => {
    if (!user) return;
    const unsubscribe = subscribeToNotifications(user.id, (incoming) => {
      setNotifications((prev) => {
        if (prev.some((n) => n.id === incoming.id)) return prev;
        return [incoming, ...prev];
      });
    });
    return unsubscribe;
  }, [user]);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const handleMarkRead = async (id: string) => {
    try {
      await markNotificationRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Could not mark notification as read.'
      );
    }
  };

  const handleMarkAllRead = async () => {
    if (!user || unreadCount === 0) return;
    setMarkingAll(true);
    try {
      await markAllNotificationsRead(user.id);
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      toast.success('All notifications marked as read.');
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Could not mark all notifications as read.'
      );
    } finally {
      setMarkingAll(false);
    }
  };

  return (
    <DashboardLayout
      title="Notifications"
      subtitle={
        unreadCount > 0
          ? `You have ${unreadCount} unread ${unreadCount === 1 ? 'notification' : 'notifications'}.`
          : 'You are all caught up on campus alerts.'
      }
      roleLabel={
        profile?.role
          ? `${profile.role.charAt(0).toUpperCase() + profile.role.slice(1)} Portal`
          : 'Campus Portal'
      }
      navItems={STUDENT_NAV_ITEMS}
      actions={
        <Button
          variant="outline"
          size="sm"
          loading={markingAll}
          disabled={unreadCount === 0 || loading}
          onClick={() => void handleMarkAllRead()}
          leftIcon={<CheckCheck className="h-4 w-4" />}
        >
          Mark All as Read
        </Button>
      }
    >
      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full rounded-2xl" />
          <Skeleton className="h-24 w-full rounded-2xl" />
          <Skeleton className="h-24 w-full rounded-2xl" />
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadNotifications()} />
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-6 w-6" />}
          title="No notifications yet"
          description="When a smart match is found or your claim status changes, real-time alerts will appear here."
        />
      ) : (
        <div className="space-y-3">
          {notifications.map((item) => {
            const meta = TYPE_META[item.type] ?? TYPE_META.info;
            const Icon = meta.icon;
            const entityLink = getEntityLink(item);

            return (
              <Card
                key={item.id}
                padding="md"
                className={
                  item.is_read
                    ? 'opacity-85'
                    : 'border-l-4 border-l-[#3B82F6] bg-[#DBEAFE]/15 dark:bg-[#1E3A5F]/25'
                }
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex items-start gap-3.5">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${meta.classes}`}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-display text-sm font-bold text-[#0A192F] dark:text-white">
                          {item.title}
                        </h2>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-600 dark:bg-[#1E3A5F] dark:text-slate-300">
                          {meta.label}
                        </span>
                        {!item.is_read && (
                          <span className="h-2 w-2 rounded-full bg-[#3B82F6]" aria-label="Unread" />
                        )}
                      </div>
                      <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                        {item.message}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-400 dark:text-slate-400">
                        <span>{formatRelativeTime(item.created_at)}</span>
                        {entityLink && (
                          <Link
                            to={entityLink}
                            className="font-semibold text-[#3B82F6] hover:underline dark:text-[#60A5FA]"
                          >
                            View Details &rarr;
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>

                  {!item.is_read && (
                    <button
                      type="button"
                      onClick={() => void handleMarkRead(item.id)}
                      className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-[#1E3A5F] dark:bg-[#112240] dark:text-slate-200 dark:hover:bg-[#1E3A5F]"
                    >
                      <Check className="h-3.5 w-3.5 text-[#3B82F6]" />
                      Mark as Read
                    </button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </DashboardLayout>
  );
}

export default NotificationsPage;
