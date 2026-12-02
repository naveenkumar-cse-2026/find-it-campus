import '@testing-library/jest-dom/vitest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { ReactNode } from 'react';
import type { User } from '@supabase/supabase-js';
import { ThemeProvider } from '../context/ThemeContext';
import { ToastProvider } from '../context/ToastContext';
import { useAuth, type AuthContextValue } from '../context/AuthContext';
import { NotificationsPage } from '../pages/notifications/NotificationsPage';
import { AdminDashboardPage } from '../pages/admin/AdminDashboardPage';
import { StaffDashboardPage } from '../pages/staff/StaffDashboardPage';
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  subscribeToNotifications,
  subscribeToDashboardUpdates,
} from '../services/notificationsService';
import {
  fetchActivityLogs,
  fetchAdminMetrics,
  fetchAllFoundReports,
  fetchAllLostReports,
  fetchAllProfiles,
} from '../services/adminService';
import { fetchAllClaims } from '../services/claimsService';
import { fetchCampusLocations, fetchCategories } from '../services/itemsService';
import {
  fetchApprovedClaimsForHandover,
  fetchHandoverHistory,
  fetchStaffFoundItems,
} from '../services/staffService';
import type { Notification, Profile } from '../types/database';

class MockResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

globalThis.ResizeObserver = MockResizeObserver as unknown as typeof ResizeObserver;

vi.mock('../context/AuthContext', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../context/AuthContext')>();
  return {
    ...actual,
    useAuth: vi.fn(),
  };
});

vi.mock('../services/notificationsService', () => ({
  fetchNotifications: vi.fn(),
  markNotificationRead: vi.fn(),
  markAllNotificationsRead: vi.fn(),
  subscribeToNotifications: vi.fn(),
  subscribeToDashboardUpdates: vi.fn(),
}));

vi.mock('../services/adminService', () => ({
  fetchAdminMetrics: vi.fn(),
  fetchAllLostReports: vi.fn(),
  fetchAllFoundReports: vi.fn(),
  fetchAllProfiles: vi.fn(),
  fetchActivityLogs: vi.fn(),
  updateReportStatus: vi.fn(),
  updateProfileRole: vi.fn(),
  updateProfileStatus: vi.fn(),
  createCategory: vi.fn(),
  toggleCategoryActive: vi.fn(),
  createCampusLocation: vi.fn(),
  toggleLocationActive: vi.fn(),
  sendBroadcastNotification: vi.fn(),
}));

vi.mock('../services/claimsService', () => ({
  fetchAllClaims: vi.fn(),
  reviewClaim: vi.fn(),
}));

vi.mock('../services/itemsService', () => ({
  fetchCategories: vi.fn(),
  fetchCampusLocations: vi.fn(),
}));

vi.mock('../services/staffService', () => ({
  fetchStaffFoundItems: vi.fn(),
  fetchApprovedClaimsForHandover: vi.fn(),
  fetchHandoverHistory: vi.fn(),
  verifyPhysicalItem: vi.fn(),
  recordHandover: vi.fn(),
}));

vi.mock('../utils/exportReports', () => ({
  exportToPDF: vi.fn(),
  exportToExcel: vi.fn(),
}));

const mockedUseAuth = vi.mocked(useAuth);
const mockedFetchNotifications = vi.mocked(fetchNotifications);
const mockedMarkAllNotificationsRead = vi.mocked(markAllNotificationsRead);
const mockedMarkNotificationRead = vi.mocked(markNotificationRead);
const mockedSubscribeToNotifications = vi.mocked(subscribeToNotifications);
const mockedSubscribeToDashboardUpdates = vi.mocked(subscribeToDashboardUpdates);

const mockedFetchAdminMetrics = vi.mocked(fetchAdminMetrics);
const mockedFetchAllLostReports = vi.mocked(fetchAllLostReports);
const mockedFetchAllFoundReports = vi.mocked(fetchAllFoundReports);
const mockedFetchAllProfiles = vi.mocked(fetchAllProfiles);
const mockedFetchActivityLogs = vi.mocked(fetchActivityLogs);
const mockedFetchAllClaims = vi.mocked(fetchAllClaims);
const mockedFetchCategories = vi.mocked(fetchCategories);
const mockedFetchCampusLocations = vi.mocked(fetchCampusLocations);

const mockedFetchStaffFoundItems = vi.mocked(fetchStaffFoundItems);
const mockedFetchApprovedClaimsForHandover = vi.mocked(fetchApprovedClaimsForHandover);
const mockedFetchHandoverHistory = vi.mocked(fetchHandoverHistory);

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
    full_name: 'Test User',
    email: 'test@campus.edu',
    student_id: 'STU-001',
    department: 'Computer Science',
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

describe('Phase 4 Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    document.documentElement.classList.remove('dark');

    mockedSubscribeToNotifications.mockReturnValue(vi.fn());
    mockedSubscribeToDashboardUpdates.mockReturnValue(vi.fn());
    mockedMarkNotificationRead.mockResolvedValue();
    mockedMarkAllNotificationsRead.mockResolvedValue();
  });

  describe('NotificationsPage', () => {
    it('renders notifications, unread count, and calls markAllNotificationsRead', async () => {
      const mockUser = { id: 'student-1', email: 'student@campus.edu' } as User;
      const mockProfile = createMockProfile({ id: 'student-1', role: 'student' });

      mockedUseAuth.mockReturnValue(
        createMockAuth({ user: mockUser, profile: mockProfile })
      );

      const sampleNotifications: Notification[] = [
        {
          id: 'notif-1',
          user_id: 'student-1',
          title: 'Smart Match Found',
          message: 'A found laptop matches your lost report.',
          type: 'match',
          related_entity_type: 'found_item',
          related_entity_id: 'found-1',
          is_read: false,
          created_at: '2026-05-01T12:00:00Z',
        },
        {
          id: 'notif-2',
          user_id: 'student-1',
          title: 'Claim Approved',
          message: 'Your ownership claim was approved.',
          type: 'claim',
          related_entity_type: 'item_claim',
          related_entity_id: 'claim-1',
          is_read: true,
          created_at: '2026-04-30T10:00:00Z',
        },
      ];

      mockedFetchNotifications.mockResolvedValue(sampleNotifications);

      renderWithProviders(<NotificationsPage />);

      expect(await screen.findByText('Smart Match Found')).toBeInTheDocument();
      expect(screen.getByText('Claim Approved')).toBeInTheDocument();
      expect(
        screen.getByText(/you have 1 unread notification\./i)
      ).toBeInTheDocument();

      const markAllBtn = screen.getByRole('button', {
        name: /mark all as read/i,
      });
      fireEvent.click(markAllBtn);

      await waitFor(() => {
        expect(mockedMarkAllNotificationsRead).toHaveBeenCalledWith('student-1');
      });
    });
  });

  describe('AdminDashboardPage', () => {
    it('renders all 7 KPI cards and export buttons', async () => {
      const mockUser = { id: 'admin-1', email: 'admin@campus.edu' } as User;
      const mockProfile = createMockProfile({
        id: 'admin-1',
        full_name: 'Campus Admin',
        role: 'admin',
      });

      mockedUseAuth.mockReturnValue(
        createMockAuth({ user: mockUser, profile: mockProfile })
      );

      mockedFetchAdminMetrics.mockResolvedValue({
        totalStudents: 420,
        totalLostItems: 58,
        totalFoundItems: 43,
        pendingClaims: 7,
        approvedClaims: 19,
        rejectedClaims: 4,
        returnedItems: 15,
      });
      mockedFetchAllLostReports.mockResolvedValue([]);
      mockedFetchAllFoundReports.mockResolvedValue([]);
      mockedFetchAllClaims.mockResolvedValue([]);
      mockedFetchAllProfiles.mockResolvedValue([]);
      mockedFetchActivityLogs.mockResolvedValue([]);
      mockedFetchCategories.mockResolvedValue([]);
      mockedFetchCampusLocations.mockResolvedValue([]);

      renderWithProviders(<AdminDashboardPage />);

      expect(await screen.findByText('Total Students')).toBeInTheDocument();
      expect(screen.getByText('420')).toBeInTheDocument();
      expect(screen.getByText('Total Lost Items')).toBeInTheDocument();
      expect(screen.getByText('58')).toBeInTheDocument();
      expect(screen.getByText('Total Found Items')).toBeInTheDocument();
      expect(screen.getByText('43')).toBeInTheDocument();
      expect(screen.getByText('Pending Claims')).toBeInTheDocument();
      expect(screen.getByText('7')).toBeInTheDocument();
      expect(screen.getByText('Approved Claims')).toBeInTheDocument();
      expect(screen.getByText('19')).toBeInTheDocument();
      expect(screen.getByText('Rejected Claims')).toBeInTheDocument();
      expect(screen.getByText('4')).toBeInTheDocument();
      expect(screen.getByText('Returned Items')).toBeInTheDocument();
      expect(screen.getByText('15')).toBeInTheDocument();

      expect(
        screen.getByRole('button', { name: /export lost reports \(pdf\)/i })
      ).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: /export found reports \(excel\)/i })
      ).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: /export claims \(pdf\)/i })
      ).toBeInTheDocument();
    });
  });

  describe('StaffDashboardPage', () => {
    it('renders Physical Verification & Storage, Approved Claims & Handover, and Handover History tabs', async () => {
      const mockUser = { id: 'staff-1', email: 'staff@campus.edu' } as User;
      const mockProfile = createMockProfile({
        id: 'staff-1',
        full_name: 'Security Officer',
        role: 'staff',
      });

      mockedUseAuth.mockReturnValue(
        createMockAuth({ user: mockUser, profile: mockProfile })
      );

      mockedFetchStaffFoundItems.mockResolvedValue([]);
      mockedFetchApprovedClaimsForHandover.mockResolvedValue([]);
      mockedFetchHandoverHistory.mockResolvedValue([]);

      renderWithProviders(<StaffDashboardPage />);

      expect(
        await screen.findByRole('button', {
          name: /physical verification & storage/i,
        })
      ).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: /approved claims & handover/i })
      ).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: /handover history/i })
      ).toBeInTheDocument();
    });
  });
});
