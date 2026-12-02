import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockSignIn = vi.fn();
const mockSignUp = vi.fn();
const mockSignOut = vi.fn();
const mockResetPasswordForEmail = vi.fn();
const mockUpdatePassword = vi.fn();
const mockToast = {
  success: vi.fn(),
  error: vi.fn(),
  info: vi.fn(),
  warning: vi.fn(),
};

let mockAuthState = {
  user: null as { id: string; email?: string } | null,
  session: null as { access_token: string } | null,
  profile: null as {
    id: string;
    role: 'student' | 'staff' | 'admin';
    is_active: boolean;
    full_name: string;
    email: string;
  } | null,
  loading: false,
};

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    ...mockAuthState,
    signIn: mockSignIn,
    signUp: mockSignUp,
    signOut: mockSignOut,
    refreshProfile: vi.fn(),
    resetPasswordForEmail: mockResetPasswordForEmail,
    updatePassword: mockUpdatePassword,
  }),
}));

vi.mock('../context/ToastContext', () => ({
  useToast: () => ({ toast: mockToast, dismiss: vi.fn() }),
}));

vi.mock('../context/ThemeContext', () => ({
  useTheme: () => ({ theme: 'light', toggleTheme: vi.fn(), setTheme: vi.fn() }),
}));

vi.mock('../lib/supabase', () => ({
  isSupabaseConfigured: true,
  isSupabaseSecretKeyBlocked: false,
  supabase: {
    auth: {
      getSession: vi.fn().mockResolvedValue({ data: { session: null }, error: null }),
      onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } })),
    },
    channel: vi.fn(() => ({ on: vi.fn().mockReturnThis(), subscribe: vi.fn().mockReturnThis() })),
    removeChannel: vi.fn(),
  },
}));

vi.mock('../services/notificationsService', () => ({
  fetchUnreadCount: vi.fn().mockResolvedValue(0),
  subscribeToNotifications: vi.fn(() => () => {}),
}));

import { StudentRegisterPage } from '../pages/auth/StudentRegisterPage';
import { StudentLoginPage } from '../pages/auth/StudentLoginPage';
import { AdminLoginPage } from '../pages/auth/AdminLoginPage';
import { ForgotPasswordPage } from '../pages/auth/ForgotPasswordPage';
import { ResetPasswordPage } from '../pages/auth/ResetPasswordPage';

describe('Authentication Audit Suite', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAuthState = {
      user: null,
      session: null,
      profile: null,
      loading: false,
    };
  });

  it('StudentRegisterPage submits all student fields and logs straight into /student', async () => {
    mockSignUp.mockResolvedValue({
      user: { id: 'u-1' },
      session: { access_token: 'tok-1' },
      error: null,
    });

    render(
      <MemoryRouter initialEntries={['/register']}>
        <Routes>
          <Route path="/register" element={<StudentRegisterPage />} />
          <Route path="/student" element={<div>Student Dashboard</div>} />
        </Routes>
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText(/full name/i), { target: { value: 'Jane Student' } });
    fireEvent.change(screen.getByLabelText(/campus email/i), { target: { value: 'jane@campus.edu' } });
    fireEvent.change(screen.getByLabelText(/student id/i), { target: { value: 'STU-2026-01' } });
    fireEvent.change(screen.getByLabelText(/phone/i), { target: { value: '9876543210' } });
    fireEvent.change(screen.getByLabelText(/department/i), { target: { value: 'Computer Science' } });
    fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: 'SecretPass1' } });
    fireEvent.change(screen.getByLabelText(/confirm password/i), { target: { value: 'SecretPass1' } });
    fireEvent.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => {
      expect(mockSignUp).toHaveBeenCalledWith({
        email: 'jane@campus.edu',
        password: 'SecretPass1',
        fullName: 'Jane Student',
        studentId: 'STU-2026-01',
        department: 'Computer Science',
        phone: '9876543210',
      });
    });

    expect(await screen.findByText('Student Dashboard')).toBeInTheDocument();
  });

  it('StudentRegisterPage displays duplicate Student ID error cleanly', async () => {
    mockSignUp.mockResolvedValue({
      user: null,
      session: null,
      error: new Error('This Student ID is already registered.'),
    });

    render(
      <MemoryRouter initialEntries={['/register']}>
        <StudentRegisterPage />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText(/full name/i), { target: { value: 'Jane Student' } });
    fireEvent.change(screen.getByLabelText(/campus email/i), { target: { value: 'jane2@campus.edu' } });
    fireEvent.change(screen.getByLabelText(/student id/i), { target: { value: '611326104099' } });
    fireEvent.change(screen.getByLabelText(/phone/i), { target: { value: '9876543210' } });
    fireEvent.change(screen.getByLabelText(/department/i), { target: { value: 'CSE' } });
    fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: 'SecretPass1' } });
    fireEvent.change(screen.getByLabelText(/confirm password/i), { target: { value: 'SecretPass1' } });
    fireEvent.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      /This Student ID is already registered/i
    );
  });

  it('StudentLoginPage redirects valid student to /student and handles invalid password', async () => {
    mockSignIn
      .mockResolvedValueOnce({ profile: null, error: new Error('Invalid login credentials') })
      .mockResolvedValueOnce({
        profile: { id: 's-1', role: 'student', is_active: true, full_name: 'Stu', email: 's@c.edu' },
        error: null,
      });

    render(
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route path="/login" element={<StudentLoginPage />} />
          <Route path="/student" element={<div>Student Dashboard</div>} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByRole('link', { name: /forgot password/i })).toHaveAttribute(
      'href',
      '/forgot-password'
    );

    fireEvent.change(screen.getByLabelText(/campus email/i), { target: { value: 's@c.edu' } });
    fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: 'wrongpass' } });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/Invalid login credentials/i);

    fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: 'correctpass' } });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));
    expect(await screen.findByText('Student Dashboard')).toBeInTheDocument();
  });

  it('AdminLoginPage blocks student accounts and allows admin accounts', async () => {
    mockSignIn
      .mockResolvedValueOnce({
        profile: { id: 's-1', role: 'student', is_active: true, full_name: 'Stu', email: 's@c.edu' },
        error: null,
      })
      .mockResolvedValueOnce({
        profile: { id: 'a-1', role: 'admin', is_active: true, full_name: 'Admin', email: 'a@c.edu' },
        error: null,
      });

    render(
      <MemoryRouter initialEntries={['/admin/login']}>
        <Routes>
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route path="/admin" element={<div>Admin Console</div>} />
        </Routes>
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText(/administrator email/i), { target: { value: 's@c.edu' } });
    fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: 'pass123' } });
    fireEvent.click(screen.getByRole('button', { name: /verify & enter console/i }));

    await waitFor(() => {
      expect(mockSignOut).toHaveBeenCalledTimes(1);
    });
    expect(await screen.findByRole('alert')).toHaveTextContent(
      /restricted to verified campus administrators/i
    );

    fireEvent.click(screen.getByRole('button', { name: /verify & enter console/i }));
    expect(await screen.findByText('Admin Console')).toBeInTheDocument();
  });

  it('ForgotPasswordPage sends reset email and ResetPasswordPage updates password', async () => {
    mockResetPasswordForEmail.mockResolvedValue({ error: null });

    const { unmount } = render(
      <MemoryRouter initialEntries={['/forgot-password']}>
        <ForgotPasswordPage />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText(/campus email/i), {
      target: { value: 'student@campus.edu' },
    });
    fireEvent.click(screen.getByRole('button', { name: /send reset link/i }));

    await waitFor(() => {
      expect(mockResetPasswordForEmail).toHaveBeenCalledWith('student@campus.edu');
    });
    expect(await screen.findByRole('status')).toHaveTextContent(/Reset link sent/i);
    unmount();

    mockAuthState.session = { access_token: 'recovery-token' };
    mockUpdatePassword.mockResolvedValue({ error: null });

    render(
      <MemoryRouter initialEntries={['/reset-password']}>
        <Routes>
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/login" element={<div>Login Page</div>} />
        </Routes>
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText(/^new password$/i), {
      target: { value: 'NewStrongPass1' },
    });
    fireEvent.change(screen.getByLabelText(/confirm new password/i), {
      target: { value: 'NewStrongPass1' },
    });
    fireEvent.click(screen.getByRole('button', { name: /update password/i }));

    await waitFor(() => {
      expect(mockUpdatePassword).toHaveBeenCalledWith('NewStrongPass1');
    });
    expect(await screen.findByText('Login Page')).toBeInTheDocument();
  });
});
