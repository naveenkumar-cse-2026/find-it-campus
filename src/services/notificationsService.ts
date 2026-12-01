import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { Notification } from '../types/database';

const SUPABASE_CONFIG_ERROR =
  'Supabase is not configured. Please add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.';

function assertSupabaseConfigured(): void {
  if (!isSupabaseConfigured) {
    throw new Error(SUPABASE_CONFIG_ERROR);
  }
}

export async function fetchNotifications(userId: string): Promise<Notification[]> {
  assertSupabaseConfigured();

  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(50);

  if (error) {
    throw new Error(`Failed to fetch notifications: ${error.message}`);
  }

  return (data ?? []) as Notification[];
}

export async function fetchUnreadCount(userId: string): Promise<number> {
  assertSupabaseConfigured();

  const { count, error } = await supabase
    .from('notifications')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('is_read', false);

  if (error) {
    throw new Error(`Failed to fetch unread notification count: ${error.message}`);
  }

  return count ?? 0;
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  assertSupabaseConfigured();

  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('id', notificationId);

  if (error) {
    throw new Error(`Failed to mark notification as read: ${error.message}`);
  }
}

export async function markAllNotificationsRead(userId: string): Promise<void> {
  assertSupabaseConfigured();

  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('user_id', userId)
    .eq('is_read', false);

  if (error) {
    throw new Error(`Failed to mark all notifications as read: ${error.message}`);
  }
}

export function subscribeToNotifications(
  userId: string,
  onInsert: (n: Notification) => void
): () => void {
  if (!isSupabaseConfigured || !userId) {
    return () => {};
  }

  const channel = supabase
    .channel(`notifications:${userId}:${Date.now()}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'notifications',
        filter: `user_id=eq.${userId}`,
      },
      (payload) => {
        if (payload.new) {
          onInsert(payload.new as Notification);
        }
      }
    )
    .subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
}

export function subscribeToDashboardUpdates(
  tables: string[],
  onChange: () => void
): () => void {
  if (!isSupabaseConfigured || tables.length === 0) {
    return () => {};
  }

  let channel = supabase.channel(`dashboard-updates:${tables.join('-')}:${Date.now()}`);

  for (const table of tables) {
    channel = channel.on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table,
      },
      () => {
        onChange();
      }
    );
  }

  channel.subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
}
