import { isSupabaseConfigured, supabase, uploadItemPhoto } from '../lib/supabase';
import type {
  ItemClaim,
  LostItem,
  NotificationType,
  Profile,
  PublicFoundItem,
} from '../types/database';
import { fetchCampusLocations, fetchCategories } from './itemsService';
import {
  findMatchesForFoundItem,
  findMatchesForLostItem,
  type ComputedMatch,
  type MatchableFoundItem,
  type MatchableLostItem,
} from './matchingEngine';

const SUPABASE_CONFIG_ERROR =
  'Supabase is not configured. Please add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.';

const CANDIDATE_STATUSES = ['Approved', 'Matched'] as const;
const MIN_MATCH_SCORE = 25;

export interface ItemClaimWithDetails extends ItemClaim {
  found_item?: PublicFoundItem | null;
  lost_item?: Pick<LostItem, 'id' | 'report_code' | 'item_name'> | null;
  claimant?: Profile | null;
}

function assertSupabaseConfigured(): void {
  if (!isSupabaseConfigured) {
    throw new Error(SUPABASE_CONFIG_ERROR);
  }
}

async function createNotification(params: {
  userId: string;
  title: string;
  message: string;
  type: NotificationType;
  relatedEntityType: string;
  relatedEntityId: string;
}): Promise<void> {
  const { error } = await supabase.from('notifications').insert({
    user_id: params.userId,
    title: params.title,
    message: params.message,
    type: params.type,
    related_entity_type: params.relatedEntityType,
    related_entity_id: params.relatedEntityId,
  });

  if (error) {
    console.warn('Failed to create notification:', error.message);
  }
}

async function logClaimActivity(params: {
  actorId: string;
  action: string;
  entityId: string;
  details?: Record<string, unknown>;
}): Promise<void> {
  const { error } = await supabase.from('activity_logs').insert({
    actor_id: params.actorId,
    action: params.action,
    entity_type: 'item_claim',
    entity_id: params.entityId,
    details: params.details ?? {},
  });

  if (error) {
    console.warn('Failed to write activity log:', error.message);
  }
}

/**
 * Fetches candidate items of the opposite type (Approved or Matched) and
 * returns smart matches with score >= 25 sorted descending.
 */
export async function fetchMatchesForItem(
  type: 'lost' | 'found',
  item: LostItem | PublicFoundItem
): Promise<ComputedMatch[]> {
  assertSupabaseConfigured();

  if (type === 'lost') {
    const [{ data, error }, categories, locations] = await Promise.all([
      supabase
        .from('public_found_items')
        .select('*')
        .in('status', [...CANDIDATE_STATUSES]),
      fetchCategories(),
      fetchCampusLocations(),
    ]);

    if (error) {
      throw new Error(`Failed to fetch candidate found items: ${error.message}`);
    }

    const categoryMap = new Map(categories.map((c) => [c.id, c]));
    const locationMap = new Map(locations.map((l) => [l.id, l]));

    const candidates: MatchableFoundItem[] = ((data ?? []) as PublicFoundItem[]).map(
      (foundItem) => ({
        ...foundItem,
        category: foundItem.category_id
          ? (categoryMap.get(foundItem.category_id) ?? null)
          : null,
        location: foundItem.location_id
          ? (locationMap.get(foundItem.location_id) ?? null)
          : null,
      })
    );

    return findMatchesForLostItem(item as MatchableLostItem, candidates, MIN_MATCH_SCORE);
  }

  const { data, error } = await supabase
    .from('lost_items')
    .select('*, category:categories(*), location:campus_locations(*)')
    .in('status', [...CANDIDATE_STATUSES]);

  if (error) {
    throw new Error(`Failed to fetch candidate lost items: ${error.message}`);
  }

  const candidates = (data ?? []) as MatchableLostItem[];
  return findMatchesForFoundItem(item as MatchableFoundItem, candidates, MIN_MATCH_SCORE);
}

/**
 * Submits a new ownership claim for a found item after verifying no active
 * non-rejected claim already exists for the same claimant and found item.
 */
export async function submitClaim(input: {
  foundItemId: string;
  lostItemId?: string | null;
  claimantId: string;
  identifyingProof: string;
  supportingPhotos?: File[];
}): Promise<ItemClaim> {
  assertSupabaseConfigured();

  const { data: existingClaims, error: checkError } = await supabase
    .from('item_claims')
    .select('id, status')
    .eq('found_item_id', input.foundItemId)
    .eq('claimant_id', input.claimantId)
    .neq('status', 'Rejected');

  if (checkError) {
    throw new Error(`Failed to verify existing claims: ${checkError.message}`);
  }

  if (existingClaims && existingClaims.length > 0) {
    throw new Error('You have already submitted a claim for this item.');
  }

  const supportingPhotos = input.supportingPhotos ?? [];
  const supportingPhotoUrls =
    supportingPhotos.length > 0
      ? await Promise.all(supportingPhotos.map((file) => uploadItemPhoto(file, 'claims')))
      : [];

  const { data, error } = await supabase
    .from('item_claims')
    .insert({
      found_item_id: input.foundItemId,
      lost_item_id: input.lostItemId ?? null,
      claimant_id: input.claimantId,
      identifying_proof: input.identifyingProof.trim(),
      supporting_photo_urls: supportingPhotoUrls,
      status: 'Pending',
    })
    .select('*')
    .single();

  if (error) {
    throw new Error(`Failed to submit claim: ${error.message}`);
  }

  const created = data as ItemClaim;

  await Promise.all([
    createNotification({
      userId: input.claimantId,
      title: 'Claim Submitted',
      message: `Your claim (${created.claim_code}) has been submitted and is pending admin review.`,
      type: 'claim',
      relatedEntityType: 'item_claim',
      relatedEntityId: created.id,
    }),
    logClaimActivity({
      actorId: input.claimantId,
      action: 'SUBMIT_CLAIM',
      entityId: created.id,
      details: {
        claim_code: created.claim_code,
        found_item_id: created.found_item_id,
        lost_item_id: created.lost_item_id,
      },
    }),
  ]);

  return created;
}

async function hydrateClaimsWithDetails(
  claims: ItemClaimWithDetails[],
  includeClaimants: boolean
): Promise<ItemClaimWithDetails[]> {
  if (claims.length === 0) {
    return [];
  }

  const foundItemIds = Array.from(new Set(claims.map((claim) => claim.found_item_id)));
  const claimantIds = includeClaimants
    ? Array.from(new Set(claims.map((claim) => claim.claimant_id)))
    : [];

  const [foundRes, profilesRes] = await Promise.all([
    supabase.from('public_found_items').select('*').in('id', foundItemIds),
    includeClaimants && claimantIds.length > 0
      ? supabase.from('profiles').select('*').in('id', claimantIds)
      : Promise.resolve({ data: [], error: null }),
  ]);

  if (foundRes.error) {
    throw new Error(`Failed to fetch found item details for claims: ${foundRes.error.message}`);
  }

  if (profilesRes.error) {
    throw new Error(`Failed to fetch claimant profiles: ${profilesRes.error.message}`);
  }

  const foundMap = new Map(
    ((foundRes.data ?? []) as PublicFoundItem[]).map((item) => [item.id, item])
  );
  const profileMap = new Map(
    ((profilesRes.data ?? []) as Profile[]).map((profile) => [profile.id, profile])
  );

  return claims.map((claim) => ({
    ...claim,
    found_item: foundMap.get(claim.found_item_id) ?? null,
    ...(includeClaimants ? { claimant: profileMap.get(claim.claimant_id) ?? null } : {}),
  }));
}

/**
 * Fetches all claims submitted by a specific student, including public found item
 * summaries and linked lost item summaries.
 */
export async function fetchMyClaims(userId: string): Promise<ItemClaimWithDetails[]> {
  assertSupabaseConfigured();

  const { data, error } = await supabase
    .from('item_claims')
    .select('*, lost_item:lost_items(id, report_code, item_name)')
    .eq('claimant_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Failed to fetch your claims: ${error.message}`);
  }

  return hydrateClaimsWithDetails((data ?? []) as ItemClaimWithDetails[], false);
}

/**
 * Fetches all claims across the campus for Admin/Staff review, including
 * claimant profile, public found item summary, and linked lost item summary.
 */
export async function fetchAllClaims(): Promise<ItemClaimWithDetails[]> {
  assertSupabaseConfigured();

  const { data, error } = await supabase
    .from('item_claims')
    .select('*, lost_item:lost_items(id, report_code, item_name)')
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Failed to fetch all claims: ${error.message}`);
  }

  return hydrateClaimsWithDetails((data ?? []) as ItemClaimWithDetails[], true);
}

/**
 * Updates a claim's review status (Admin-only workflow; never auto-approved).
 * When approved, marks the corresponding found item as 'Claimed'.
 */
export async function reviewClaim(input: {
  claimId: string;
  reviewerId: string;
  status: 'Under Review' | 'Approved' | 'Rejected';
  reviewNotes?: string;
}): Promise<ItemClaim> {
  assertSupabaseConfigured();

  const reviewedAt = new Date().toISOString();
  const trimmedNotes = input.reviewNotes?.trim() || null;

  const { data, error } = await supabase
    .from('item_claims')
    .update({
      status: input.status,
      reviewed_by: input.reviewerId,
      review_notes: trimmedNotes,
      reviewed_at: reviewedAt,
    })
    .eq('id', input.claimId)
    .select('*')
    .single();

  if (error) {
    throw new Error(`Failed to review claim: ${error.message}`);
  }

  const updated = data as ItemClaim;

  if (input.status === 'Approved') {
    const { error: foundError } = await supabase
      .from('found_items')
      .update({ status: 'Claimed' })
      .eq('id', updated.found_item_id);

    if (foundError) {
      throw new Error(`Claim approved, but failed to update found item status: ${foundError.message}`);
    }
  }

  const notificationTitle =
    input.status === 'Approved'
      ? 'Claim Approved'
      : input.status === 'Rejected'
        ? 'Claim Rejected'
        : 'Claim Under Review';

  const noteSuffix = trimmedNotes ? ` Note: ${trimmedNotes}` : '';
  const notificationMessage =
    input.status === 'Approved'
      ? `Your claim (${updated.claim_code}) has been approved! Please bring your student ID to collect the item.${noteSuffix}`
      : input.status === 'Rejected'
        ? `Your claim (${updated.claim_code}) was not approved.${noteSuffix}`
        : `Your claim (${updated.claim_code}) is currently under review.${noteSuffix}`;

  await Promise.all([
    createNotification({
      userId: updated.claimant_id,
      title: notificationTitle,
      message: notificationMessage,
      type: 'claim',
      relatedEntityType: 'item_claim',
      relatedEntityId: updated.id,
    }),
    logClaimActivity({
      actorId: input.reviewerId,
      action: 'REVIEW_CLAIM',
      entityId: updated.id,
      details: {
        claim_code: updated.claim_code,
        status: input.status,
        found_item_id: updated.found_item_id,
      },
    }),
  ]);

  return updated;
}
