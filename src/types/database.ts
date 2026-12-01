export type UserRole = 'student' | 'staff' | 'admin';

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
  | 'Rejected'
  | 'Completed';

export type NotificationType = 'info' | 'match' | 'claim' | 'status' | 'system';

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  student_id: string | null;
  department: string | null;
  phone: string | null;
  role: UserRole;
  avatar_url: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  name: string;
  icon: string | null;
  description: string | null;
  is_active: boolean;
  created_at: string;
}

export interface CampusLocation {
  id: string;
  name: string;
  building_code: string | null;
  zone: string | null;
  is_active: boolean;
  created_at: string;
}

export interface LostItem {
  id: string;
  report_code: string;
  user_id: string;
  item_name: string;
  category_id: string | null;
  description: string;
  item_color: string;
  last_seen_date: string;
  location_id: string | null;
  photo_urls: string[];
  identifying_details: string | null;
  status: ReportStatus;
  is_suspicious: boolean;
  admin_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface FoundItem {
  id: string;
  report_code: string;
  user_id: string;
  assigned_staff_id: string | null;
  item_name: string;
  category_id: string | null;
  description: string;
  item_color: string | null;
  found_date: string;
  location_id: string | null;
  photo_urls: string[];
  storage_location: string | null;
  finder_details: string | null;
  hidden_identifying_details: string | null;
  is_verified_physical: boolean;
  status: ReportStatus;
  is_suspicious: boolean;
  admin_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface PublicFoundItem {
  id: string;
  report_code: string;
  user_id: string;
  assigned_staff_id: string | null;
  item_name: string;
  category_id: string | null;
  description: string;
  item_color: string | null;
  found_date: string;
  location_id: string | null;
  photo_urls: string[];
  storage_location: string | null;
  is_verified_physical: boolean;
  status: ReportStatus;
  is_suspicious: boolean;
  created_at: string;
  updated_at: string;
}

export interface ItemMatch {
  id: string;
  lost_item_id: string;
  found_item_id: string;
  match_score: number;
  matching_characteristics: string[];
  is_dismissed: boolean;
  created_at: string;
}

export interface ItemClaim {
  id: string;
  claim_code: string;
  found_item_id: string;
  lost_item_id: string | null;
  claimant_id: string;
  identifying_proof: string;
  supporting_photo_urls: string[];
  status: ClaimStatus;
  reviewed_by: string | null;
  review_notes: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface HandoverRecord {
  id: string;
  claim_id: string;
  found_item_id: string;
  student_id: string;
  staff_id: string;
  student_id_verified: boolean;
  verification_method: string;
  handover_notes: string | null;
  handed_over_at: string;
  created_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: NotificationType;
  related_entity_type: string | null;
  related_entity_id: string | null;
  is_read: boolean;
  created_at: string;
}

export interface ActivityLog {
  id: string;
  actor_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  details: Record<string, unknown>;
  created_at: string;
}
