import '@testing-library/jest-dom/vitest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import type { User } from '@supabase/supabase-js';
import { ThemeProvider, useTheme } from '../context/ThemeContext';
import { StatusBadge, type ReportStatus } from '../components/ui/StatusBadge';
import { ProtectedRoute } from '../components/auth/ProtectedRoute';
import { useAuth, type AuthContextValue } from '../context/AuthContext';
import type { Profile } from '../types/database';

vi.mock('../context/AuthContext', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../context/AuthContext')>();
  return {
    ...actual,
    useAuth: vi.fn(),
  };
});

const mockedUseAuth = vi.mocked(useAuth);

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

function ThemeConsumer() {
  const { theme, toggleTheme } = useTheme();
  return (
    <div>
      <span data-testid="theme-value">{theme}</span>
      <button type="button" onClick={toggleTheme}>
        Toggle Theme
      </button>
    </div>
  );
}

describe('Phase 1 Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    document.documentElement.classList.remove('dark');
  });

  describe('ThemeProvider & useTheme', () => {
    it('toggles between light and dark and updates document.documentElement.classList', () => {
      render(
        <ThemeProvider>
          <ThemeConsumer />
        </ThemeProvider>
      );

      expect(screen.getByTestId('theme-value')).toHaveTextContent('light');
      expect(document.documentElement.classList.contains('dark')).toBe(false);

      fireEvent.click(screen.getByRole('button', { name: /toggle theme/i }));

      expect(screen.getByTestId('theme-value')).toHaveTextContent('dark');
      expect(document.documentElement.classList.contains('dark')).toBe(true);

      fireEvent.click(screen.getByRole('button', { name: /toggle theme/i }));

      expect(screen.getByTestId('theme-value')).toHaveTextContent('light');
      expect(document.documentElement.classList.contains('dark')).toBe(false);
    });
  });

  describe('StatusBadge', () => {
    const reportStatuses: ReportStatus[] = [
      'Pending',
      'Under Review',
      'Approved',
      'Matched',
      'Claimed',
      'Rejected',
      'Returned',
      'Closed',
    ];

    it.each(reportStatuses)('renders "%s" status without throwing', (status) => {
      render(<StatusBadge status={status} />);
      expect(screen.getByText(status)).toBeInTheDocument();
    });
  });

  describe('ProtectedRoute', () => {
    it('shows loading indicator when loading is true', () => {
      mockedUseAuth.mockReturnValue(createMockAuth({ loading: true }));

      render(
        <MemoryRouter initialEntries={['/protected']}>
          <Routes>
            <Route
              path="/protected"
              element={
                <ProtectedRoute>
                  <div>Secret Content</div>
                </ProtectedRoute>
              }
            />
          </Routes>
        </MemoryRouter>
      );

      expect(screen.getByRole('status', { name: /loading authentication/i })).toBeInTheDocument();
      expect(screen.getByText(/verifying your session/i)).toBeInTheDocument();
      expect(screen.queryByText('Secret Content')).not.toBeInTheDocument();
    });

    it('redirects to /login when user is null', () => {
      mockedUseAuth.mockReturnValue(createMockAuth({ loading: false, user: null }));

      render(
        <MemoryRouter initialEntries={['/protected']}>
          <Routes>
            <Route path="/login" element={<div>Login Page</div>} />
            <Route
              path="/protected"
              element={
                <ProtectedRoute>
                  <div>Secret Content</div>
                </ProtectedRoute>
              }
            />
          </Routes>
        </MemoryRouter>
      );

      expect(screen.getByText('Login Page')).toBeInTheDocument();
      expect(screen.queryByText('Secret Content')).not.toBeInTheDocument();
    });

    it('renders children when authenticated with an allowed role', () => {
      const mockUser = { id: 'user-1', email: 'test@campus.edu' } as User;
      const mockProfile = createMockProfile({ role: 'student' });

      mockedUseAuth.mockReturnValue(
        createMockAuth({
          loading: false,
          user: mockUser,
          profile: mockProfile,
        })
      );

      render(
        <MemoryRouter initialEntries={['/protected']}>
          <Routes>
            <Route path="/login" element={<div>Login Page</div>} />
            <Route
              path="/protected"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <div>Student Dashboard</div>
                </ProtectedRoute>
              }
            />
          </Routes>
        </MemoryRouter>
      );

      expect(screen.getByText('Student Dashboard')).toBeInTheDocument();
    });

    it('redirects when role is not in allowedRoles', () => {
      const mockUser = { id: 'user-1', email: 'test@campus.edu' } as User;
      const mockProfile = createMockProfile({ role: 'student' });

      mockedUseAuth.mockReturnValue(
        createMockAuth({
          loading: false,
          user: mockUser,
          profile: mockProfile,
        })
      );

      render(
        <MemoryRouter initialEntries={['/admin-only']}>
          <Routes>
            <Route path="/student" element={<div>Student Home</div>} />
            <Route
              path="/admin-only"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <div>Admin Panel</div>
                </ProtectedRoute>
              }
            />
          </Routes>
        </MemoryRouter>
      );

      expect(screen.getByText('Student Home')).toBeInTheDocument();
      expect(screen.queryByText('Admin Panel')).not.toBeInTheDocument();
    });
  });
});
