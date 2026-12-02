import '@testing-library/jest-dom/vitest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { ReactNode } from 'react';
import type { User } from '@supabase/supabase-js';
import { ThemeProvider } from '../context/ThemeContext';
import { ToastProvider } from '../context/ToastContext';
import { useAuth, type AuthContextValue } from '../context/AuthContext';
import { BrowseLostPage } from '../pages/items/BrowseLostPage';
import { BrowseFoundPage } from '../pages/items/BrowseFoundPage';
import { ReportLostPage } from '../pages/items/ReportLostPage';
import {
  createLostItem,
  fetchCampusLocations,
  fetchCategories,
  fetchFoundItems,
  fetchLostItems,
} from '../services/itemsService';
import type {
  CampusLocation,
  Category,
  LostItem,
  Profile,
  PublicFoundItem,
} from '../types/database';

vi.mock('../context/AuthContext', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../context/AuthContext')>();
  return {
    ...actual,
    useAuth: vi.fn(),
  };
});

vi.mock('../services/itemsService', () => ({
  fetchCategories: vi.fn(),
  fetchCampusLocations: vi.fn(),
  fetchLostItems: vi.fn(),
  fetchFoundItems: vi.fn(),
  createLostItem: vi.fn(),
}));

const mockedUseAuth = vi.mocked(useAuth);
const mockedFetchCategories = vi.mocked(fetchCategories);
const mockedFetchCampusLocations = vi.mocked(fetchCampusLocations);
const mockedFetchLostItems = vi.mocked(fetchLostItems);
const mockedFetchFoundItems = vi.mocked(fetchFoundItems);
const mockedCreateLostItem = vi.mocked(createLostItem);

const mockCategories: Category[] = [
  {
    id: 'cat-1',
    name: 'Electronics',
    icon: 'laptop',
    description: 'Laptops, phones, headphones',
    is_active: true,
    created_at: '2026-01-01T00:00:00Z',
  },
];

const mockLocations: CampusLocation[] = [
  {
    id: 'loc-1',
    name: 'Main Library',
    building_code: 'LIB',
    zone: 'Central',
    is_active: true,
    created_at: '2026-01-01T00:00:00Z',
  },
];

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

function createMockProfile(overrides: Partial<Profile> = {}): Profile {
  return {
    id: 'user-1',
    full_name: 'Student Tester',
    email: 'student@campus.edu',
    student_id: 'STU-101',
    department: 'Engineering',
    phone: null,
    role: 'student',
    avatar_url: null,
    is_active: true,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
    ...overrides,
  };
}

function renderWithProviders(ui: ReactNode) {
  return render(
    <ThemeProvider>
      <ToastProvider>
        <MemoryRouter>{ui}</MemoryRouter>
      </ToastProvider>
    </ThemeProvider>
  );
}

describe('Phase 2 Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    document.documentElement.classList.remove('dark');

    mockedUseAuth.mockReturnValue(createMockAuth());
    mockedFetchCategories.mockResolvedValue(mockCategories);
    mockedFetchCampusLocations.mockResolvedValue(mockLocations);
    mockedFetchLostItems.mockResolvedValue([]);
    mockedFetchFoundItems.mockResolvedValue([]);
  });

  describe('BrowseLostPage', () => {
    it('renders search/filter controls and displays fetched lost items with report_code and StatusBadge', async () => {
      const sampleLostItem: LostItem & {
        category?: Category;
        location?: CampusLocation;
      } = {
        id: 'lost-1',
        report_code: 'FIC-LOST-2026-0001',
        user_id: 'user-1',
        item_name: 'Silver MacBook Pro',
        category_id: 'cat-1',
        description: 'Left in quiet study area on second floor.',
        item_color: 'Silver',
        last_seen_date: '2026-05-01',
        location_id: 'loc-1',
        photo_urls: [],
        identifying_details: null,
        status: 'Approved',
        is_suspicious: false,
        admin_notes: null,
        created_at: '2026-05-01T10:00:00Z',
        updated_at: '2026-05-01T10:00:00Z',
        category: mockCategories[0],
        location: mockLocations[0],
      };

      mockedFetchLostItems.mockResolvedValue([sampleLostItem]);

      renderWithProviders(<BrowseLostPage />);

      expect(
        screen.getByPlaceholderText(/search item name, description, or fic-lost code/i)
      ).toBeInTheDocument();
      expect(screen.getByLabelText(/filter by category/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/filter by location/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/filter by status/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/date from/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/date to/i)).toBeInTheDocument();

      expect(await screen.findByText('Silver MacBook Pro')).toBeInTheDocument();
      expect(screen.getByText('FIC-LOST-2026-0001')).toBeInTheDocument();
      expect(screen.getByText('Approved', { selector: 'span' })).toBeInTheDocument();
    });

    it('renders EmptyState when no lost items match', async () => {
      mockedFetchLostItems.mockResolvedValue([]);

      renderWithProviders(<BrowseLostPage />);

      expect(
        await screen.findByText('No lost items match your search')
      ).toBeInTheDocument();
    });
  });

  describe('BrowseFoundPage', () => {
    it('displays found items and never renders hidden_identifying_details', async () => {
      const sampleFoundItem: PublicFoundItem & {
        hidden_identifying_details?: string;
        category?: Category;
        location?: CampusLocation;
      } = {
        id: 'found-1',
        report_code: 'FIC-FOUND-2026-0042',
        user_id: 'staff-1',
        assigned_staff_id: 'staff-1',
        item_name: 'Blue Hydro Flask',
        category_id: 'cat-1',
        description: 'Found near library entrance.',
        item_color: 'Blue',
        found_date: '2026-05-02',
        location_id: 'loc-1',
        photo_urls: [],
        storage_location: 'Security Desk A',
        is_verified_physical: true,
        status: 'Approved',
        is_suspicious: false,
        created_at: '2026-05-02T12:00:00Z',
        updated_at: '2026-05-02T12:00:00Z',
        hidden_identifying_details: 'SECRET_STICKER_INITIALS_XYZ',
        category: mockCategories[0],
        location: mockLocations[0],
      };

      mockedFetchFoundItems.mockResolvedValue([sampleFoundItem]);

      renderWithProviders(<BrowseFoundPage />);

      expect(await screen.findByText('Blue Hydro Flask')).toBeInTheDocument();
      expect(screen.getByText('FIC-FOUND-2026-0042')).toBeInTheDocument();
      expect(screen.getByText('Approved', { selector: 'span' })).toBeInTheDocument();
      expect(
        screen.queryByText(/SECRET_STICKER_INITIALS_XYZ/i)
      ).not.toBeInTheDocument();
    });
  });

  describe('ReportLostPage', () => {
    it('validates required fields before calling createLostItem', async () => {
      const mockUser = { id: 'user-1', email: 'student@campus.edu' } as User;
      const mockProfile = createMockProfile();

      mockedUseAuth.mockReturnValue(
        createMockAuth({
          user: mockUser,
          profile: mockProfile,
          loading: false,
        })
      );

      mockedCreateLostItem.mockResolvedValue({
        id: 'lost-new',
        report_code: 'FIC-LOST-2026-0099',
        user_id: 'user-1',
        item_name: 'Wireless Earbuds',
        category_id: 'cat-1',
        description: 'Black charging case with small scratch on lid.',
        item_color: 'Black',
        last_seen_date: '2026-05-03',
        location_id: 'loc-1',
        photo_urls: [],
        identifying_details: null,
        status: 'Pending',
        is_suspicious: false,
        admin_notes: null,
        created_at: '2026-05-03T09:00:00Z',
        updated_at: '2026-05-03T09:00:00Z',
      });

      renderWithProviders(<ReportLostPage />);

      // Wait for categories & locations to load
      await screen.findByRole('option', { name: 'Electronics' });

      const submitBtn = screen.getByRole('button', {
        name: /submit lost item report/i,
      });

      // Submit with empty fields -> fails item name validation
      fireEvent.click(submitBtn);
      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Please enter the item name (at least 2 characters).'
      );
      expect(mockedCreateLostItem).not.toHaveBeenCalled();

      // Fill item name only -> fails category validation
      fireEvent.change(screen.getByLabelText(/item name/i), {
        target: { value: 'Wireless Earbuds' },
      });
      fireEvent.click(submitBtn);
      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Please select an item category.'
      );
      expect(mockedCreateLostItem).not.toHaveBeenCalled();

      // Fill remaining required fields -> calls createLostItem
      fireEvent.change(screen.getByLabelText(/category/i), {
        target: { value: 'cat-1' },
      });
      fireEvent.change(screen.getByLabelText(/item color/i), {
        target: { value: 'Black' },
      });
      fireEvent.change(screen.getByLabelText(/last seen campus location/i), {
        target: { value: 'loc-1' },
      });
      fireEvent.change(screen.getByLabelText(/description/i), {
        target: { value: 'Black charging case with small scratch on lid.' },
      });

      fireEvent.click(submitBtn);

      await waitFor(() => {
        expect(mockedCreateLostItem).toHaveBeenCalledTimes(1);
      });
      expect(mockedCreateLostItem).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: 'user-1',
          itemName: 'Wireless Earbuds',
          categoryId: 'cat-1',
          itemColor: 'Black',
          locationId: 'loc-1',
          description: 'Black charging case with small scratch on lid.',
        })
      );
    });
  });
});
