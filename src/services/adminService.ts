import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type {
  ActivityLog,
  CampusLocation,
  Category,
  FoundItem,
  LostItem,
  Profile,
  ReportStatus,
  UserRole,
} from '../types/database';

export interface AdminMetrics {
  totalStudents: number;
  totalLostItems: number;
  totalFoundItems: number;
  pendingClaims: number;
  approvedClaims: number;
  rejectedClaims: number;
  returnedItems: number;
}

const SUPABASE_CONFIG_ERROR =
  'Supabase is not configured. Please add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.';

function assertSupabaseConfigured(): void {
  if (!isSupabaseConfigured) {
    throw new Error(SUPABASE_CONFIG_ERROR);
  }
}

async function logAdminActivity(params: {
  actorId: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  details?: Record<string, unknown>;
}): Promise<void> {
  const { error } = await supabase.from('activity_logs').insert({
    actor_id: params.actorId,
    action: params.action,
    entity_type: params.entityType,
    entity_id: params.entityId ?? null,
    details: params.details ?? {},
  });

  if (error) {
    console.warn('Failed to write admin activity log:', error.message);
  }
}

export async function fetchAdminMetrics(): Promise<AdminMetrics> {
  assertSupabaseConfigured();

  const [
    studentsRes,
    lostRes,
    foundRes,
    pendingClaimsRes,
    approvedClaimsRes,
    rejectedClaimsRes,
    returnedRes,
  ] = await Promise.all([
    supabase
      .from('profiles')
      .select('*', { count: 'exact', head: true })
      .eq('role', 'student'),
    supabase.from('lost_items').select('*', { count: 'exact', head: true }),
    supabase.from('found_items').select('*', { count: 'exact', head: true }),
    supabase
      .from('item_claims')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'Pending'),
    supabase
      .from('item_claims')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'Approved'),
    supabase
      .from('item_claims')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'Rejected'),
    supabase
      .from('found_items')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'Returned'),
  ]);

  const firstError = [
    studentsRes.error,
    lostRes.error,
    foundRes.error,
    pendingClaimsRes.error,
    approvedClaimsRes.error,
    rejectedClaimsRes.error,
    returnedRes.error,
  ].find(Boolean);

  if (firstError) {
    throw new Error(`Failed to fetch admin metrics: ${firstError.message}`);
  }

  return {
    totalStudents: studentsRes.count ?? 0,
    totalLostItems: lostRes.count ?? 0,
    totalFoundItems: foundRes.count ?? 0,
    pendingClaims: pendingClaimsRes.count ?? 0,
    approvedClaims: approvedClaimsRes.count ?? 0,
    rejectedClaims: rejectedClaimsRes.count ?? 0,
    returnedItems: returnedRes.count ?? 0,
  };
}

export async function fetchAllProfiles(): Promise<Profile[]> {
  assertSupabaseConfigured();

  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Failed to fetch profiles: ${error.message}`);
  }

  return (data ?? []) as Profile[];
}

export async function updateProfileStatus(
  userId: string,
  isActive: boolean,
  actorId: string
): Promise<void> {
  assertSupabaseConfigured();

  const { error } = await supabase
    .from('profiles')
    .update({ is_active: isActive })
    .eq('id', userId);

  if (error) {
    throw new Error(`Failed to update user status: ${error.message}`);
  }

  await logAdminActivity({
    actorId,
    action: isActive ? 'ACTIVATE_USER' : 'DEACTIVATE_USER',
    entityType: 'profile',
    entityId: userId,
    details: { is_active: isActive },
  });
}

export async function updateProfileRole(
  userId: string,
  role: UserRole,
  actorId: string
): Promise<void> {
  assertSupabaseConfigured();

  const { error } = await supabase
    .from('profiles')
    .update({ role })
    .eq('id', userId);

  if (error) {
    throw new Error(`Failed to update user role: ${error.message}`);
  }

  await logAdminActivity({
    actorId,
    action: 'UPDATE_USER_ROLE',
    entityType: 'profile',
    entityId: userId,
    details: { role },
  });
}

export async function fetchAllLostReports(): Promise<LostItem[]> {
  assertSupabaseConfigured();

  const { data, error } = await supabase
    .from('lost_items')
    .select(
      '*, category:categories(*), location:campus_locations(*), reporter:profiles!lost_items_user_id_fkey(full_name, email, student_id)'
    )
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Failed to fetch lost reports: ${error.message}`);
  }

  return (data ?? []) as LostItem[];
}

export async function fetchAllFoundReports(): Promise<FoundItem[]> {
  assertSupabaseConfigured();

  const { data, error } = await supabase
    .from('found_items')
    .select(
      '*, category:categories(*), location:campus_locations(*), reporter:profiles!found_items_user_id_fkey(full_name, email, student_id)'
    )
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Failed to fetch found reports: ${error.message}`);
  }

  return (data ?? []) as FoundItem[];
}

export async function updateReportStatus(input: {
  type: 'lost' | 'found';
  id: string;
  status: ReportStatus;
  adminNotes?: string;
  isSuspicious?: boolean;
  assignedStaffId?: string | null;
  actorId: string;
  reporterId: string;
  reportCode: string;
}): Promise<void> {
  assertSupabaseConfigured();

  const table = input.type === 'lost' ? 'lost_items' : 'found_items';
  const updatePayload: Record<string, unknown> = {
    status: input.status,
  };

  if (input.adminNotes !== undefined) {
    updatePayload.admin_notes = input.adminNotes;
  }
  if (input.isSuspicious !== undefined) {
    updatePayload.is_suspicious = input.isSuspicious;
  }
  if (input.type === 'found' && input.assignedStaffId !== undefined) {
    updatePayload.assigned_staff_id = input.assignedStaffId;
  }

  const { error } = await supabase.from(table).update(updatePayload).eq('id', input.id);

  if (error) {
    throw new Error(`Failed to update report status: ${error.message}`);
  }

  const entityType = input.type === 'lost' ? 'lost_item' : 'found_item';

  const { error: notifError } = await supabase.from('notifications').insert({
    user_id: input.reporterId,
    title: `Report ${input.reportCode} Status Updated`,
    message: `Your ${input.type} item report (${input.reportCode}) is now "${input.status}".`,
    type: 'status',
    related_entity_type: entityType,
    related_entity_id: input.id,
  });

  if (notifError) {
    console.warn('Failed to send report status notification:', notifError.message);
  }

  await logAdminActivity({
    actorId: input.actorId,
    action: 'UPDATE_REPORT_STATUS',
    entityType,
    entityId: input.id,
    details: {
      report_code: input.reportCode,
      status: input.status,
      is_suspicious: input.isSuspicious,
    },
  });
}

export async function createCategory(input: {
  name: string;
  icon?: string;
  description?: string;
}): Promise<Category> {
  assertSupabaseConfigured();

  const { data, error } = await supabase
    .from('categories')
    .insert({
      name: input.name.trim(),
      icon: input.icon?.trim() || null,
      description: input.description?.trim() || null,
      is_active: true,
    })
    .select('*')
    .single();

  if (error) {
    throw new Error(`Failed to create category: ${error.message}`);
  }

  return data as Category;
}

export async function toggleCategoryActive(id: string, isActive: boolean): Promise<void> {
  assertSupabaseConfigured();

  const { error } = await supabase
    .from('categories')
    .update({ is_active: isActive })
    .eq('id', id);

  if (error) {
    throw new Error(`Failed to update category: ${error.message}`);
  }
}

export async function createCampusLocation(input: {
  name: string;
  building_code?: string;
  zone?: string;
}): Promise<CampusLocation> {
  assertSupabaseConfigured();

  const { data, error } = await supabase
    .from('campus_locations')
    .insert({
      name: input.name.trim(),
      building_code: input.building_code?.trim() || null,
      zone: input.zone?.trim() || null,
      is_active: true,
    })
    .select('*')
    .single();

  if (error) {
    throw new Error(`Failed to create campus location: ${error.message}`);
  }

  return data as CampusLocation;
}

export async function toggleLocationActive(id: string, isActive: boolean): Promise<void> {
  assertSupabaseConfigured();

  const { error } = await supabase
    .from('campus_locations')
    .update({ is_active: isActive })
    .eq('id', id);

  if (error) {
    throw new Error(`Failed to update campus location: ${error.message}`);
  }
}

export async function sendBroadcastNotification(input: {
  title: string;
  message: string;
  targetRole: UserRole | 'all';
}): Promise<number> {
  assertSupabaseConfigured();

  let profileQuery = supabase
    .from('profiles')
    .select('id')
    .eq('is_active', true);

  if (input.targetRole !== 'all') {
    profileQuery = profileQuery.eq('role', input.targetRole);
  }

  const { data: recipients, error: profileError } = await profileQuery;

  if (profileError) {
    throw new Error(`Failed to load notification recipients: ${profileError.message}`);
  }

  const recipientIds = (recipients ?? []).map((p: { id: string }) => p.id);
  if (recipientIds.length === 0) {
    return 0;
  }

  const rows = recipientIds.map((userId) => ({
    user_id: userId,
    title: input.title.trim(),
    message: input.message.trim(),
    type: 'system' as const,
  }));

  const { error: insertError } = await supabase.from('notifications').insert(rows);

  if (insertError) {
    throw new Error(`Failed to send broadcast notification: ${insertError.message}`);
  }

  return recipientIds.length;
}

export async function fetchActivityLogs(limit = 50): Promise<ActivityLog[]> {
  assertSupabaseConfigured();

  const { data, error } = await supabase
    .from('activity_logs')
    .select('*, actor:profiles(full_name, email, role)')
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) {
    throw new Error(`Failed to fetch activity logs: ${error.message}`);
  }

  return (data ?? []) as ActivityLog[];
}
