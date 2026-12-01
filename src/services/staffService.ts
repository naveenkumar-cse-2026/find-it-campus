import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { FoundItem, HandoverRecord, ItemClaim } from '../types/database';

const SUPABASE_CONFIG_ERROR =
  'Supabase is not configured. Please add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.';

function assertSupabaseConfigured(): void {
  if (!isSupabaseConfigured) {
    throw new Error(SUPABASE_CONFIG_ERROR);
  }
}

async function logStaffActivity(params: {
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
    console.warn('Failed to write staff activity log:', error.message);
  }
}

export async function fetchStaffFoundItems(): Promise<FoundItem[]> {
  assertSupabaseConfigured();

  const { data, error } = await supabase
    .from('found_items')
    .select(
      '*, category:categories(*), location:campus_locations(*), reporter:profiles!found_items_user_id_fkey(full_name, email)'
    )
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Failed to fetch found items for staff: ${error.message}`);
  }

  return (data ?? []) as FoundItem[];
}

export async function verifyPhysicalItem(input: {
  foundItemId: string;
  staffId: string;
  storageLocation: string;
  isVerified: boolean;
}): Promise<void> {
  assertSupabaseConfigured();

  const { error } = await supabase
    .from('found_items')
    .update({
      is_verified_physical: input.isVerified,
      storage_location: input.storageLocation.trim() || null,
      assigned_staff_id: input.staffId,
    })
    .eq('id', input.foundItemId);

  if (error) {
    throw new Error(`Failed to verify physical item: ${error.message}`);
  }

  await logStaffActivity({
    actorId: input.staffId,
    action: 'VERIFY_PHYSICAL_ITEM',
    entityType: 'found_item',
    entityId: input.foundItemId,
    details: {
      is_verified_physical: input.isVerified,
      storage_location: input.storageLocation,
    },
  });
}

export async function fetchApprovedClaimsForHandover(): Promise<ItemClaim[]> {
  assertSupabaseConfigured();

  const { data, error } = await supabase
    .from('item_claims')
    .select(
      '*, claimant:profiles!item_claims_claimant_id_fkey(*), found_item:found_items(*, category:categories(*), location:campus_locations(*)), lost_item:lost_items(id, report_code, item_name)'
    )
    .eq('status', 'Approved')
    .order('reviewed_at', { ascending: false });

  if (error) {
    throw new Error(`Failed to fetch approved claims for handover: ${error.message}`);
  }

  return (data ?? []) as ItemClaim[];
}

export async function recordHandover(input: {
  claimId: string;
  foundItemId: string;
  lostItemId?: string | null;
  studentId: string;
  staffId: string;
  verificationMethod: string;
  handoverNotes?: string;
}): Promise<HandoverRecord> {
  assertSupabaseConfigured();

  const { data: claim, error: claimFetchError } = await supabase
    .from('item_claims')
    .select('id, status, claim_code')
    .eq('id', input.claimId)
    .maybeSingle();

  if (claimFetchError) {
    throw new Error(`Failed to verify claim status: ${claimFetchError.message}`);
  }

  if (!claim) {
    throw new Error('Claim record not found.');
  }

  if (claim.status !== 'Approved') {
    throw new Error(`Only Approved claims can be handed over (current status: ${claim.status}).`);
  }

  const { data: existingHandover, error: existingError } = await supabase
    .from('handover_records')
    .select('id')
    .eq('claim_id', input.claimId)
    .maybeSingle();

  if (existingError) {
    throw new Error(`Failed to check existing handover: ${existingError.message}`);
  }

  if (existingHandover) {
    throw new Error('This claim has already been handed over.');
  }

  const { data: handover, error: handoverError } = await supabase
    .from('handover_records')
    .insert({
      claim_id: input.claimId,
      found_item_id: input.foundItemId,
      student_id: input.studentId,
      staff_id: input.staffId,
      student_id_verified: true,
      verification_method: input.verificationMethod.trim(),
      handover_notes: input.handoverNotes?.trim() || null,
    })
    .select('*')
    .single();

  if (handoverError) {
    throw new Error(`Failed to record handover: ${handoverError.message}`);
  }

  const { error: updateClaimError } = await supabase
    .from('item_claims')
    .update({ status: 'Completed' })
    .eq('id', input.claimId);

  if (updateClaimError) {
    throw new Error(`Handover recorded, but failed to complete claim: ${updateClaimError.message}`);
  }

  const { error: updateFoundError } = await supabase
    .from('found_items')
    .update({ status: 'Returned' })
    .eq('id', input.foundItemId);

  if (updateFoundError) {
    throw new Error(
      `Handover recorded, but failed to update found item status: ${updateFoundError.message}`
    );
  }

  if (input.lostItemId) {
    const { error: updateLostError } = await supabase
      .from('lost_items')
      .update({ status: 'Returned' })
      .eq('id', input.lostItemId);

    if (updateLostError) {
      console.warn('Failed to mark linked lost item as Returned:', updateLostError.message);
    }
  }

  const { error: notifError } = await supabase.from('notifications').insert({
    user_id: input.studentId,
    title: 'Item Handover Completed',
    message: `Your claim (${claim.claim_code}) has been completed and your item has been handed over.`,
    type: 'claim',
    related_entity_type: 'item_claim',
    related_entity_id: input.claimId,
  });

  if (notifError) {
    console.warn('Failed to send handover notification:', notifError.message);
  }

  await logStaffActivity({
    actorId: input.staffId,
    action: 'RECORD_HANDOVER',
    entityType: 'handover_record',
    entityId: (handover as HandoverRecord).id,
    details: {
      claim_id: input.claimId,
      claim_code: claim.claim_code,
      found_item_id: input.foundItemId,
      student_id: input.studentId,
      verification_method: input.verificationMethod,
    },
  });

  return handover as HandoverRecord;
}

export async function fetchHandoverHistory(): Promise<HandoverRecord[]> {
  assertSupabaseConfigured();

  const { data, error } = await supabase
    .from('handover_records')
    .select(
      '*, found_item:found_items(*), student:profiles!handover_records_student_id_fkey(full_name, email, student_id), staff:profiles!handover_records_staff_id_fkey(full_name, email), claim:item_claims(claim_code, identifying_proof)'
    )
    .order('handed_over_at', { ascending: false });

  if (error) {
    throw new Error(`Failed to fetch handover history: ${error.message}`);
  }

  return (data ?? []) as HandoverRecord[];
}
