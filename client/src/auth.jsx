import { createContext, use, useEffect, useMemo, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { supabase } from './supabase.js';
import { Loading } from './components/ui/States.jsx';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(undefined); // undefined = still checking

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (active) setSession(data.session ?? null);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next ?? null));
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const value = useMemo(
    () => ({
      session,
      user: session?.user ?? null,
      ready: session !== undefined,
      signIn: (email, password) => supabase.auth.signInWithPassword({ email, password }),
      // The confirmation link comes back to this app, which picks the session up from the URL.
      signUp: (email, password) =>
        supabase.auth.signUp({ email, password, options: { emailRedirectTo: `${window.location.origin}/` } }),
      // The reset link opens /reset-password with a short-lived recovery session.
      requestPasswordReset: (email) =>
        supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` }),
      updatePassword: (password) => supabase.auth.updateUser({ password }),
      resendConfirmation: (email) =>
        supabase.auth.resend({ type: 'signup', email, options: { emailRedirectTo: `${window.location.origin}/` } }),
      signOut: () => supabase.auth.signOut(),
    }),
    [session],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth() {
  const ctx = use(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}

export function RequireAuth({ children }) {
  const { ready, session } = useAuth();
  const location = useLocation();
  if (!ready) return <Loading />;
  if (!session) return <Navigate to="/login" replace state={{ from: location }} />;
  return children;
}
