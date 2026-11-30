import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  signOut,
} from 'firebase/auth';
import { auth, BOOTSTRAPPED_ADMIN_EMAIL, DEMO_ACCOUNT } from '../lib/firebase';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  isBootstrappedAdmin: boolean;
  loginWithEmail: (identifier: string, password: string) => Promise<void>;
  loginDemoAccount: () => Promise<void>;
  registerWithEmail: (identifier: string, password: string, displayName: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function normalizeIdentifierToEmail(identifier: string): string {
  const trimmed = identifier.trim();
  if (!trimmed) return '';
  if (trimmed.includes('@')) return trimmed.toLowerCase();
  const sanitized = trimmed.toLowerCase().replace(/[^a-z0-9._-]/g, '');
  return `${sanitized}@terminalops.id`;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const loginWithEmail = async (identifier: string, password: string) => {
    const email = normalizeIdentifierToEmail(identifier);
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      const isDemoCreds =
        email === DEMO_ACCOUNT.email && password === DEMO_ACCOUNT.password;

      if (
        isDemoCreds &&
        (code === 'auth/user-not-found' || code === 'auth/invalid-credential')
      ) {
        const credential = await createUserWithEmailAndPassword(
          auth,
          DEMO_ACCOUNT.email,
          DEMO_ACCOUNT.password
        );
        await updateProfile(credential.user, {
          displayName: DEMO_ACCOUNT.displayName,
        });
        setUser({ ...credential.user });
        return;
      }
      throw err;
    }
  };

  const loginDemoAccount = async () => {
    await loginWithEmail(DEMO_ACCOUNT.email, DEMO_ACCOUNT.password);
  };

  const registerWithEmail = async (
    identifier: string,
    password: string,
    displayName: string
  ) => {
    const normalizedEmail = normalizeIdentifierToEmail(identifier);
    const credential = await createUserWithEmailAndPassword(auth, normalizedEmail, password);
    if (displayName.trim()) {
      await updateProfile(credential.user, { displayName: displayName.trim() });
    }
    setUser({ ...credential.user });
  };

  const logout = async () => {
    await signOut(auth);
  };

  const isBootstrappedAdmin = Boolean(
    user?.emailVerified && user?.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isBootstrappedAdmin,
        loginWithEmail,
        loginDemoAccount,
        registerWithEmail,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
