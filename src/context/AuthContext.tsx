import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { AuthError, Session, User } from '@supabase/supabase-js';
import {
  isSupabaseConfigured,
  isSupabaseSecretKeyBlocked,
  supabase,
} from '../lib/supabase';
import type { Profile } from '../types/database';

export interface SignUpParams {
  email: string;
  password: string;
  fullName: string;
  studentId?: string;
  department?: string;
  phone?: string;
}

export interface SignInResult {
  profile: Profile | null;
  error: AuthError | Error | null;
}

export interface SignUpResult {
  user: User | null;
  session: Session | null;
  error: AuthError | Error | null;
}

export interface AuthContextValue {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<SignInResult>;
  signUp: (params: SignUpParams) => Promise<SignUpResult>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<Profile | null>;
  resetPasswordForEmail: (email: string) => Promise<{ error: AuthError | Error | null }>;
  updatePassword: (newPassword: string) => Promise<{ error: AuthError | Error | null }>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

async function fetchUserProfile(userId: string): Promise<{
  profile: Profile | null;
  error: Error | null;
}> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  if (error) {
    return { profile: null, error: new Error(error.message) };
  }

  return { profile: (data as Profile | null) ?? null, error: null };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      return;
    }

    let isMounted = true;

    const initializeAuth = async () => {
      try {
        const {
          data: { session: initialSession },
          error,
        } = await supabase.auth.getSession();

        if (!isMounted) return;

        if (error) {
          setSession(null);
          setUser(null);
          setProfile(null);
          setLoading(false);
          return;
        }

        setSession(initialSession);
        setUser(initialSession?.user ?? null);

        if (initialSession?.user) {
          const { profile: fetchedProfile } = await fetchUserProfile(
            initialSession.user.id
          );
          if (isMounted) {
            setProfile(fetchedProfile);
          }
        } else {
          setProfile(null);
        }
      } catch {
        if (isMounted) {
          setSession(null);
          setUser(null);
          setProfile(null);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    void initializeAuth();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, nextSession) => {
      if (!isMounted) return;

      setSession(nextSession);
      setUser(nextSession?.user ?? null);

      if (nextSession?.user) {
        const { profile: fetchedProfile } = await fetchUserProfile(
          nextSession.user.id
        );
        if (isMounted) {
          setProfile(fetchedProfile);
          setLoading(false);
        }
      } else {
        setProfile(null);
        setLoading(false);
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const signIn = useCallback(
    async (email: string, password: string): Promise<SignInResult> => {
      if (!isSupabaseConfigured) {
        return {
          profile: null,
          error: new Error(
            isSupabaseSecretKeyBlocked
              ? 'Configuration error: a Supabase secret/service_role key was set in the browser environment. Replace VITE_SUPABASE_ANON_KEY with your Publishable (anon) key and rotate the exposed secret key.'
              : 'Supabase is not configured.'
          ),
        };
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        if (error.message.toLowerCase().includes('email not confirmed')) {
          return {
            profile: null,
            error: new Error(
              'Please confirm your email address first using the verification link sent to your inbox.'
            ),
          };
        }
        return { profile: null, error };
      }

      setSession(data.session);
      setUser(data.user);

      if (!data.user) {
        setProfile(null);
        return { profile: null, error: null };
      }

      const { profile: fetchedProfile, error: profileError } =
        await fetchUserProfile(data.user.id);

      if (profileError) {
        setProfile(null);
        return { profile: null, error: profileError };
      }

      setProfile(fetchedProfile);
      return { profile: fetchedProfile, error: null };
    },
    []
  );

  const signUp = useCallback(
    async ({
      email,
      password,
      fullName,
      studentId,
      department,
      phone,
    }: SignUpParams): Promise<SignUpResult> => {
      if (!isSupabaseConfigured) {
        return {
          user: null,
          session: null,
          error: new Error(
            isSupabaseSecretKeyBlocked
              ? 'Configuration error: a Supabase secret/service_role key was set in the browser environment. Replace VITE_SUPABASE_ANON_KEY with your Publishable (anon) key and rotate the exposed secret key.'
              : 'Supabase is not configured.'
          ),
        };
      }

      const cleanEmail = email.trim();
      const cleanFullName = fullName.trim();
      const cleanStudentId = studentId?.trim() || null;
      const cleanDepartment = department?.trim() || null;
      const cleanPhone = phone?.trim() || null;

      if (cleanStudentId) {
        const { data: isAvailable, error: checkError } = await supabase.rpc(
          'check_student_id_available',
          { p_student_id: cleanStudentId }
        );
        if (!checkError && isAvailable === false) {
          return {
            user: null,
            session: null,
            error: new Error(
              'This Student ID is already registered. Please sign in to your existing account or contact campus support.'
            ),
          };
        }
      }

      const emailRedirectTo =
        typeof window !== 'undefined'
          ? `${window.location.origin}/login`
          : undefined;

      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          emailRedirectTo,
          data: {
            full_name: cleanFullName,
            student_id: cleanStudentId,
            department: cleanDepartment,
            phone: cleanPhone,
            role: 'student',
          },
        },
      });

      if (error) {
        if (import.meta.env.DEV) {
          console.error('[Auth] Student registration failed:', error.message);
        }
        const lower = error.message.toLowerCase();
        const friendlyError = lower.includes('database error saving new user')
          ? new Error(
              'Unable to complete registration. The email or Student ID may already be in use.'
            )
          : lower.includes('rate limit')
            ? new Error(
                'Too many verification emails were requested recently. Please wait a few minutes before trying again.'
              )
            : error;
        return {
          user: null,
          session: null,
          error: friendlyError,
        };
      }

      return {
        user: data.user ?? null,
        session: data.session ?? null,
        error: null,
      };
    },
    []
  );

  const signOut = useCallback(async (): Promise<void> => {
    if (isSupabaseConfigured) {
      await supabase.auth.signOut();
    }
    setSession(null);
    setUser(null);
    setProfile(null);
  }, []);

  const refreshProfile = useCallback(async (): Promise<Profile | null> => {
    if (!isSupabaseConfigured || !user) {
      return null;
    }

    const { profile: fetchedProfile } = await fetchUserProfile(user.id);
    setProfile(fetchedProfile);
    return fetchedProfile;
  }, [user]);

  const resetPasswordForEmail = useCallback(
    async (email: string): Promise<{ error: AuthError | Error | null }> => {
      if (!isSupabaseConfigured) {
        return {
          error: new Error(
            isSupabaseSecretKeyBlocked
              ? 'Configuration error: a Supabase secret/service_role key was set in the browser environment.'
              : 'Supabase is not configured.'
          ),
        };
      }

      const redirectTo =
        typeof window !== 'undefined'
          ? `${window.location.origin}/reset-password`
          : undefined;

      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo,
      });

      if (error && error.message.toLowerCase().includes('rate limit')) {
        return {
          error: new Error(
            'Too many password reset emails were requested recently. Please wait a few minutes before trying again.'
          ),
        };
      }

      return { error: error ?? null };
    },
    []
  );

  const updatePassword = useCallback(
    async (newPassword: string): Promise<{ error: AuthError | Error | null }> => {
      if (!isSupabaseConfigured) {
        return { error: new Error('Supabase is not configured.') };
      }

      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      return { error: error ?? null };
    },
    []
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      session,
      profile,
      loading,
      signIn,
      signUp,
      signOut,
      refreshProfile,
      resetPasswordForEmail,
      updatePassword,
    }),
    [
      user,
      session,
      profile,
      loading,
      signIn,
      signUp,
      signOut,
      refreshProfile,
      resetPasswordForEmail,
      updatePassword,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
