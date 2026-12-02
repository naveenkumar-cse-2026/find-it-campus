import '@testing-library/jest-dom/vitest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { User } from '@supabase/supabase-js';
import {
  computeMatchScore,
  findMatchesForLostItem,
  type MatchableFoundItem,
  type MatchableLostItem,
} from '../services/matchingEngine';
import { ClaimModal } from '../components/claims/ClaimModal';
import { ToastProvider } from '../context/ToastContext';
import { useAuth, type AuthContextValue } from '../context/AuthContext';
import { submitClaim } from '../services/claimsService';
import { fetchStudentDashboardData } from '../services/itemsService';
import type { PublicFoundItem } from '../types/database';

vi.mock('../context/AuthContext', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../context/AuthContext')>();
  return {
    ...actual,
    useAuth: vi.fn(),
  };
});

vi.mock('../services/claimsService', () => ({
  submitClaim: vi.fn(),
}));

vi.mock('../services/itemsService', () => ({
  fetchStudentDashboardData: vi.fn(),
}));

const mockedUseAuth = vi.mocked(useAuth);
const mockedSubmitClaim = vi.mocked(submitClaim);
const mockedFetchStudentDashboardData = vi.mocked(fetchStudentDashboardData);

function createMockAuth(overrides: Partial<AuthContextValue> = {}): AuthContextValue {
  return {
    user: null,
    session: null,
    profile: null,
    loading: false,
    signIn: vi.fn(),
    signUp: vi.fn(),
    signOut: vi.fn(),
    refreshProfile: vi.fn(),
    resetPasswordForEmail: vi.fn(),
    updatePassword: vi.fn(),
    ...overrides,
  };
}

function makeLostItem(overrides: Partial<MatchableLostItem> = {}): MatchableLostItem {
  return {
    id: 'lost-1',
    report_code: 'FIC-LOST-2026-0001',
    user_id: 'user-1',
    item_name: 'Space Gray MacBook Pro',
    category_id: 'cat-electronics',
    description: '14 inch laptop with university sticker and protective sleeve',
    item_color: 'Space Gray',
    last_seen_date: '2026-05-01',
    location_id: 'loc-library',
    photo_urls: [],
    identifying_details: null,
    status: 'Approved',
    is_suspicious: false,
    admin_notes: null,
    created_at: '2026-05-01T10:00:00Z',
    updated_at: '2026-05-01T10:00:00Z',
    category: {
      id: 'cat-electronics',
      name: 'Electronics',
      icon: null,
      description: null,
      is_active: true,
      created_at: '2026-01-01T00:00:00Z',
    },
    location: {
      id: 'loc-library',
      name: 'Main Library',
      building_code: 'LIB',
      zone: 'Central',
      is_active: true,
      created_at: '2026-01-01T00:00:00Z',
    },
    ...overrides,
  };
}

function makeFoundItem(overrides: Partial<MatchableFoundItem> = {}): MatchableFoundItem {
  return {
    id: 'found-1',
    report_code: 'FIC-FOUND-2026-0001',
    user_id: 'staff-1',
    assigned_staff_id: 'staff-1',
    item_name: 'Space Gray MacBook Pro',
    category_id: 'cat-electronics',
    description: '14 inch laptop with university sticker and protective sleeve',
    item_color: 'Space Gray',
    found_date: '2026-05-01',
    location_id: 'loc-library',
    photo_urls: [],
    storage_location: 'Security Desk',
    is_verified_physical: true,
    status: 'Approved',
    is_suspicious: false,
    created_at: '2026-05-01T12:00:00Z',
    updated_at: '2026-05-01T12:00:00Z',
    category: {
      id: 'cat-electronics',
      name: 'Electronics',
      icon: null,
      description: null,
      is_active: true,
      created_at: '2026-01-01T00:00:00Z',
    },
    location: {
      id: 'loc-library',
      name: 'Main Library',
      building_code: 'LIB',
      zone: 'Central',
      is_active: true,
      created_at: '2026-01-01T00:00:00Z',
    },
    ...overrides,
  };
}

describe('Phase 3 Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedUseAuth.mockReturnValue(createMockAuth());
    mockedFetchStudentDashboardData.mockResolvedValue({
      lostItems: [],
      foundItems: [],
      claims: [],
      returnedItems: [],
    });
  });

  describe('computeMatchScore', () => {
    it('returns a high score (>= 85) when category, item name, color, keywords, location, and date match closely', () => {
      const lost = makeLostItem();
      const found = makeFoundItem({ found_date: '2026-05-02' });

      const result = computeMatchScore(lost, found);

      expect(result.score).toBeGreaterThanOrEqual(85);
      expect(result.characteristics).toContain('Exact Category');
      expect(result.characteristics).toContain('Matching Item Name');
      expect(result.characteristics).toContain('Matching Color');
      expect(result.characteristics).toContain('Same Campus Location');
    });

    it('returns a low score (< 25) when category, color, location, and keywords are completely different', () => {
      const lost = makeLostItem();
      const found = makeFoundItem({
        category_id: 'cat-clothing',
        category: {
          id: 'cat-clothing',
          name: 'Clothing',
          icon: null,
          description: null,
          is_active: true,
          created_at: '2026-01-01T00:00:00Z',
        },
        item_name: 'Red Umbrella',
        item_color: 'Crimson',
        description: 'Compact folding umbrella with wooden handle',
        location_id: 'loc-gym',
        location: {
          id: 'loc-gym',
          name: 'Athletics Center',
          building_code: 'GYM',
          zone: 'North',
          is_active: true,
          created_at: '2026-01-01T00:00:00Z',
        },
        found_date: '2026-06-15',
      });

      const result = computeMatchScore(lost, found);

      expect(result.score).toBeLessThan(25);
    });

    it('awards partial color points and "Matching Color" characteristic for partial color match', () => {
      const lost = makeLostItem({ item_color: 'navy blue' });
      const found = makeFoundItem({ item_color: 'blue' });

      const result = computeMatchScore(lost, found);

      expect(result.breakdown.color).toBe(12);
      expect(result.characteristics).toContain('Matching Color');
    });

    it.each([
      { foundDate: '2026-05-01', expectedScore: 10, label: '0 days' },
      { foundDate: '2026-05-02', expectedScore: 10, label: '1 day' },
      { foundDate: '2026-05-03', expectedScore: 8, label: '2 days' },
      { foundDate: '2026-05-04', expectedScore: 8, label: '3 days' },
      { foundDate: '2026-05-05', expectedScore: 5, label: '4 days' },
      { foundDate: '2026-05-08', expectedScore: 5, label: '7 days' },
      { foundDate: '2026-05-09', expectedScore: 2, label: '8 days' },
      { foundDate: '2026-05-15', expectedScore: 2, label: '14 days' },
      { foundDate: '2026-05-16', expectedScore: 0, label: '15 days (>14)' },
    ])(
      'decays date proximity properly for $label ($foundDate -> $expectedScore pts)',
      ({ foundDate, expectedScore }) => {
        const lost = makeLostItem({ last_seen_date: '2026-05-01' });
        const found = makeFoundItem({ found_date: foundDate });

        const result = computeMatchScore(lost, found);

        expect(result.breakdown.dateProximity).toBe(expectedScore);
      }
    );
  });

  describe('findMatchesForLostItem', () => {
    it('filters out matches below minScore and sorts descending by score', () => {
      const lost = makeLostItem();

      const exactMatch = makeFoundItem({
        id: 'found-high',
        report_code: 'FIC-FOUND-HIGH',
      });

      const partialMatch = makeFoundItem({
        id: 'found-mid',
        report_code: 'FIC-FOUND-MID',
        item_name: 'Laptop Charger',
        item_color: 'Black',
        description: 'Black laptop power adapter',
        location_id: 'loc-cafeteria',
        location: {
          id: 'loc-cafeteria',
          name: 'Student Union',
          building_code: 'SU',
          zone: 'South',
          is_active: true,
          created_at: '2026-01-01T00:00:00Z',
        },
        found_date: '2026-05-04',
      });

      const unrelatedItem = makeFoundItem({
        id: 'found-low',
        report_code: 'FIC-FOUND-LOW',
        category_id: 'cat-keys',
        category: {
          id: 'cat-keys',
          name: 'Keys',
          icon: null,
          description: null,
          is_active: true,
          created_at: '2026-01-01T00:00:00Z',
        },
        item_name: 'Brass Dorm Key',
        item_color: 'Gold',
        description: 'Single brass key on blue lanyard',
        location_id: 'loc-dorm',
        location: {
          id: 'loc-dorm',
          name: 'North Hall',
          building_code: 'NH',
          zone: 'North',
          is_active: true,
          created_at: '2026-01-01T00:00:00Z',
        },
        found_date: '2026-06-20',
      });

      const matches = findMatchesForLostItem(
        lost,
        [partialMatch, unrelatedItem, exactMatch],
        25
      );

      expect(matches).toHaveLength(2);
      expect(matches[0].foundItem?.id).toBe('found-high');
      expect(matches[1].foundItem?.id).toBe('found-mid');
      expect(matches[0].score).toBeGreaterThanOrEqual(matches[1].score);
      expect(matches.every((m) => m.score >= 25)).toBe(true);
    });
  });

  describe('ClaimModal', () => {
    const sampleFoundItem: PublicFoundItem = {
      id: 'found-1',
      report_code: 'FIC-FOUND-2026-0001',
      user_id: 'staff-1',
      assigned_staff_id: 'staff-1',
      item_name: 'Space Gray MacBook Pro',
      category_id: 'cat-electronics',
      description: 'Found in Main Library',
      item_color: 'Space Gray',
      found_date: '2026-05-01',
      location_id: 'loc-library',
      photo_urls: [],
      storage_location: 'Security Desk',
      is_verified_physical: true,
      status: 'Approved',
      is_suspicious: false,
      created_at: '2026-05-01T12:00:00Z',
      updated_at: '2026-05-01T12:00:00Z',
    };

    it('validates identifyingProof minimum length (10 chars) before calling submitClaim', async () => {
      mockedUseAuth.mockReturnValue(
        createMockAuth({
          user: { id: 'user-1', email: 'student@campus.edu' } as User,
        })
      );

      render(
        <ToastProvider>
          <ClaimModal
            isOpen={true}
            onClose={vi.fn()}
            foundItem={sampleFoundItem}
          />
        </ToastProvider>
      );

      const proofInput = screen.getByLabelText(/identifying proof/i);
      fireEvent.change(proofInput, { target: { value: 'Too short' } });

      fireEvent.click(
        screen.getByRole('button', { name: /submit ownership claim/i })
      );

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Please provide at least 10 characters of identifying proof so staff can verify ownership.'
      );
      expect(mockedSubmitClaim).not.toHaveBeenCalled();
    });

    it('displays duplicate claim error gracefully when submitClaim rejects', async () => {
      mockedUseAuth.mockReturnValue(
        createMockAuth({
          user: { id: 'user-1', email: 'student@campus.edu' } as User,
        })
      );

      mockedSubmitClaim.mockRejectedValue(
        new Error('You have already submitted a claim for this item.')
      );

      const onClose = vi.fn();
      render(
        <ToastProvider>
          <ClaimModal
            isOpen={true}
            onClose={onClose}
            foundItem={sampleFoundItem}
          />
        </ToastProvider>
      );

      const proofInput = screen.getByLabelText(/identifying proof/i);
      fireEvent.change(proofInput, {
        target: { value: 'Serial number C02X12345678 and sticker on bottom.' },
      });

      fireEvent.click(
        screen.getByRole('button', { name: /submit ownership claim/i })
      );

      await waitFor(() => {
        expect(mockedSubmitClaim).toHaveBeenCalledTimes(1);
      });

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'You have already submitted a claim for this item.'
      );
      expect(onClose).not.toHaveBeenCalled();
    });
  });
});
