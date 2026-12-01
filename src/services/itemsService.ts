import { isSupabaseConfigured, supabase, uploadItemPhoto } from '../lib/supabase';
import type {
  CampusLocation,
  Category,
  FoundItem,
  ItemClaim,
  LostItem,
  Profile,
  PublicFoundItem,
} from '../types/database';

export interface ItemFilters {
  search?: string;
  categoryId?: string;
  locationId?: string;
  status?: string;
  dateFrom?: string;
  dateTo?: string;
}

const SUPABASE_CONFIG_ERROR =
  'Supabase is not configured. Please add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.';

function assertSupabaseConfigured(): void {
  if (!isSupabaseConfigured) {
    throw new Error(SUPABASE_CONFIG_ERROR);
  }
}

function sanitizeSearchTerm(raw: string): string {
  return raw.trim().replace(/[%_,()]/g, '');
}

async function logActivity(params: {
  actorId: string;
  action: string;
  entityType: string;
  entityId: string;
  details?: Record<string, unknown>;
}): Promise<void> {
  const { error } = await supabase.from('activity_logs').insert({
    actor_id: params.actorId,
    action: params.action,
    entity_type: params.entityType,
    entity_id: params.entityId,
    details: params.details ?? {},
  });

  if (error) {
    // Activity logging should not block the primary user action if it fails
    console.warn('Failed to write activity log:', error.message);
  }
}

export async function fetchCategories(): Promise<Category[]> {
  assertSupabaseConfigured();

  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .eq('is_active', true)
    .order('name', { ascending: true });

  if (error) {
    throw new Error(`Failed to fetch categories: ${error.message}`);
  }

  return (data ?? []) as Category[];
}

export async function fetchCampusLocations(): Promise<CampusLocation[]> {
  assertSupabaseConfigured();

  const { data, error } = await supabase
    .from('campus_locations')
    .select('*')
    .eq('is_active', true)
    .order('name', { ascending: true });

  if (error) {
    throw new Error(`Failed to fetch campus locations: ${error.message}`);
  }

  return (data ?? []) as CampusLocation[];
}

export async function fetchLostItems(filters?: ItemFilters): Promise<LostItem[]> {
  assertSupabaseConfigured();

  let query = supabase
    .from('lost_items')
    .select('*, category:categories(*), location:campus_locations(*)')
    .order('created_at', { ascending: false });

  if (filters?.search) {
    const term = sanitizeSearchTerm(filters.search);
    if (term) {
      query = query.or(
        `item_name.ilike.%${term}%,description.ilike.%${term}%,report_code.ilike.%${term}%`
      );
    }
  }

  if (filters?.categoryId) {
    query = query.eq('category_id', filters.categoryId);
  }

  if (filters?.locationId) {
    query = query.eq('location_id', filters.locationId);
  }

  if (filters?.status) {
    query = query.eq('status', filters.status);
  }

  if (filters?.dateFrom) {
    query = query.gte('last_seen_date', filters.dateFrom);
  }

  if (filters?.dateTo) {
    query = query.lte('last_seen_date', filters.dateTo);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(`Failed to fetch lost items: ${error.message}`);
  }

  return (data ?? []) as LostItem[];
}

export async function fetchFoundItems(filters?: ItemFilters): Promise<PublicFoundItem[]> {
  assertSupabaseConfigured();

  let query = supabase
    .from('public_found_items')
    .select('*')
    .order('created_at', { ascending: false });

  if (filters?.search) {
    const term = sanitizeSearchTerm(filters.search);
    if (term) {
      query = query.or(
        `item_name.ilike.%${term}%,description.ilike.%${term}%,report_code.ilike.%${term}%`
      );
    }
  }

  if (filters?.categoryId) {
    query = query.eq('category_id', filters.categoryId);
  }

  if (filters?.locationId) {
    query = query.eq('location_id', filters.locationId);
  }

  if (filters?.status) {
    query = query.eq('status', filters.status);
  }

  if (filters?.dateFrom) {
    query = query.gte('found_date', filters.dateFrom);
  }

  if (filters?.dateTo) {
    query = query.lte('found_date', filters.dateTo);
  }

  const [{ data, error }, categories, locations] = await Promise.all([
    query,
    fetchCategories(),
    fetchCampusLocations(),
  ]);

  if (error) {
    throw new Error(`Failed to fetch found items: ${error.message}`);
  }

  const categoryMap = new Map(categories.map((c) => [c.id, c]));
  const locationMap = new Map(locations.map((l) => [l.id, l]));

  return ((data ?? []) as PublicFoundItem[]).map((item) => ({
    ...item,
    category: item.category_id ? (categoryMap.get(item.category_id) ?? null) : null,
    location: item.location_id ? (locationMap.get(item.location_id) ?? null) : null,
  })) as PublicFoundItem[];
}

export async function fetchLostItemById(id: string): Promise<LostItem | null> {
  assertSupabaseConfigured();

  const { data, error } = await supabase
    .from('lost_items')
    .select('*, category:categories(*), location:campus_locations(*)')
    .eq('id', id)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to fetch lost item: ${error.message}`);
  }

  return (data as LostItem | null) ?? null;
}

export async function fetchFoundItemById(
  id: string,
  includePrivate = false
): Promise<PublicFoundItem | FoundItem | null> {
  assertSupabaseConfigured();

  if (includePrivate) {
    const { data, error } = await supabase
      .from('found_items')
      .select('*, category:categories(*), location:campus_locations(*)')
      .eq('id', id)
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to fetch found item: ${error.message}`);
    }

    return (data as FoundItem | null) ?? null;
  }

  const { data, error } = await supabase
    .from('public_found_items')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to fetch found item: ${error.message}`);
  }

  if (!data) {
    return null;
  }

  const item = data as PublicFoundItem;
  const [categories, locations] = await Promise.all([
    item.category_id ? fetchCategories() : Promise.resolve([]),
    item.location_id ? fetchCampusLocations() : Promise.resolve([]),
  ]);

  return {
    ...item,
    category: item.category_id
      ? (categories.find((c) => c.id === item.category_id) ?? null)
      : null,
    location: item.location_id
      ? (locations.find((l) => l.id === item.location_id) ?? null)
      : null,
  } as PublicFoundItem;
}

export async function createLostItem(input: {
  userId: string;
  itemName: string;
  categoryId: string;
  description: string;
  itemColor: string;
  lastSeenDate: string;
  locationId: string;
  identifyingDetails?: string;
  photos: File[];
}): Promise<LostItem> {
  assertSupabaseConfigured();

  const photoUrls =
    input.photos.length > 0
      ? await Promise.all(input.photos.map((file) => uploadItemPhoto(file, 'lost')))
      : [];

  const { data, error } = await supabase
    .from('lost_items')
    .insert({
      user_id: input.userId,
      item_name: input.itemName.trim(),
      category_id: input.categoryId || null,
      description: input.description.trim(),
      item_color: input.itemColor.trim(),
      last_seen_date: input.lastSeenDate,
      location_id: input.locationId || null,
      identifying_details: input.identifyingDetails?.trim() || null,
      photo_urls: photoUrls,
    })
    .select('*, category:categories(*), location:campus_locations(*)')
    .single();

  if (error) {
    throw new Error(`Failed to create lost item report: ${error.message}`);
  }

  const created = data as LostItem;

  await logActivity({
    actorId: input.userId,
    action: 'CREATE_LOST_ITEM',
    entityType: 'lost_item',
    entityId: created.id,
    details: {
      report_code: created.report_code,
      item_name: created.item_name,
    },
  });

  return created;
}

export async function createFoundItem(input: {
  userId: string;
  itemName: string;
  categoryId: string;
  description: string;
  itemColor?: string;
  foundDate: string;
  locationId: string;
  storageLocation?: string;
  finderDetails?: string;
  hiddenIdentifyingDetails?: string;
  photos: File[];
}): Promise<FoundItem> {
  assertSupabaseConfigured();

  const photoUrls =
    input.photos.length > 0
      ? await Promise.all(input.photos.map((file) => uploadItemPhoto(file, 'found')))
      : [];

  const { data, error } = await supabase
    .from('found_items')
    .insert({
      user_id: input.userId,
      item_name: input.itemName.trim(),
      category_id: input.categoryId || null,
      description: input.description.trim(),
      item_color: input.itemColor?.trim() || null,
      found_date: input.foundDate,
      location_id: input.locationId || null,
      storage_location: input.storageLocation?.trim() || null,
      finder_details: input.finderDetails?.trim() || null,
      hidden_identifying_details: input.hiddenIdentifyingDetails?.trim() || null,
      photo_urls: photoUrls,
    })
    .select('*, category:categories(*), location:campus_locations(*)')
    .single();

  if (error) {
    throw new Error(`Failed to create found item report: ${error.message}`);
  }

  const created = data as FoundItem;

  await logActivity({
    actorId: input.userId,
    action: 'CREATE_FOUND_ITEM',
    entityType: 'found_item',
    entityId: created.id,
    details: {
      report_code: created.report_code,
      item_name: created.item_name,
    },
  });

  return created;
}

export async function fetchStudentDashboardData(userId: string): Promise<{
  lostItems: LostItem[];
  foundItems: FoundItem[];
  claims: ItemClaim[];
  returnedItems: LostItem[];
}> {
  assertSupabaseConfigured();

  const [lostRes, foundRes, claimsRes] = await Promise.all([
    supabase
      .from('lost_items')
      .select('*, category:categories(*), location:campus_locations(*)')
      .eq('user_id', userId)
      .order('created_at', { ascending: false }),
    supabase
      .from('found_items')
      .select('*, category:categories(*), location:campus_locations(*)')
      .eq('user_id', userId)
      .order('created_at', { ascending: false }),
    supabase
      .from('item_claims')
      .select('*')
      .eq('claimant_id', userId)
      .order('created_at', { ascending: false }),
  ]);

  if (lostRes.error) {
    throw new Error(`Failed to fetch student lost items: ${lostRes.error.message}`);
  }
  if (foundRes.error) {
    throw new Error(`Failed to fetch student found items: ${foundRes.error.message}`);
  }
  if (claimsRes.error) {
    throw new Error(`Failed to fetch student claims: ${claimsRes.error.message}`);
  }

  const lostItems = (lostRes.data ?? []) as LostItem[];
  const foundItems = (foundRes.data ?? []) as FoundItem[];
  const claims = (claimsRes.data ?? []) as ItemClaim[];
  const returnedItems = lostItems.filter((item) => item.status === 'Returned');

  return {
    lostItems,
    foundItems,
    claims,
    returnedItems,
  };
}

export async function updateStudentProfile(
  userId: string,
  updates: {
    full_name: string;
    student_id?: string | null;
    department?: string | null;
    phone?: string | null;
  }
): Promise<Profile> {
  assertSupabaseConfigured();

  const { data, error } = await supabase
    .from('profiles')
    .update({
      full_name: updates.full_name.trim(),
      student_id: updates.student_id?.trim() || null,
      department: updates.department?.trim() || null,
      phone: updates.phone?.trim() || null,
    })
    .eq('id', userId)
    .select('*')
    .single();

  if (error) {
    throw new Error(`Failed to update profile: ${error.message}`);
  }

  return data as Profile;
}
