'use client';

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import type { UserProfile, UserRole } from '@ekhamari/shared';
import {
  getFirebaseAuth,
  getFirebaseDb,
  googleProvider,
  isFirebaseConfigured,
} from './firebase';
import { handleFirestoreError, OperationType } from './firestore-errors';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  isConfigured: boolean;
  signInWithGoogle: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (params: {
    name: string;
    phone: string;
    email: string;
    password: string;
    role: Exclude<UserRole, 'admin'>;
  }) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function buildProfilePayload(
  uid: string,
  opts: {
    name: string;
    phone?: string;
    email?: string | null;
    avatarUrl?: string | null;
    role: Exclude<UserRole, 'admin'>;
  }
): UserProfile {
  const now = new Date().toISOString();
  const payload: UserProfile = {
    uid,
    name: opts.name.slice(0, 100) || 'খামারি ব্যবহারকারী',
    phone: opts.phone ? opts.phone.slice(0, 25) : '',
    role: opts.role,
    createdAt: now,
    updatedAt: now,
  };
  if (opts.email) {
    payload.email = opts.email.slice(0, 254);
  }
  if (opts.avatarUrl && /^https?:\/\//.test(opts.avatarUrl)) {
    payload.avatarUrl = opts.avatarUrl.slice(0, 1000);
  }
  return payload;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setLoading(false);
      return;
    }

    const auth = getFirebaseAuth();
    const db = getFirebaseDb();
    if (!auth) {
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser && db) {
        const userPath = `users/${nextUser.uid}`;
        try {
          const snap = await getDoc(doc(db, 'users', nextUser.uid));
          if (snap.exists()) {
            setProfile(snap.data() as UserProfile);
          } else {
            const newProfile = buildProfilePayload(nextUser.uid, {
              name: nextUser.displayName || 'খামারি ব্যবহারকারী',
              phone: nextUser.phoneNumber || undefined,
              email: nextUser.email,
              avatarUrl: nextUser.photoURL,
              role: 'farmer',
            });
            await setDoc(doc(db, 'users', nextUser.uid), newProfile);
            setProfile(newProfile);
          }
        } catch (error) {
          console.error('Failed to load/create user profile:', error);
          setProfile(null);
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  async function signInWithGoogle() {
    const auth = getFirebaseAuth();
    const db = getFirebaseDb();
    if (!auth || !db) throw new Error('Firebase এখনো কনফিগার করা হয়নি।');

    const credential = await signInWithPopup(auth, googleProvider);
    const signedInUser = credential.user;
    const userPath = `users/${signedInUser.uid}`;

    try {
      const snap = await getDoc(doc(db, 'users', signedInUser.uid));
      if (snap.exists()) {
        setProfile(snap.data() as UserProfile);
      } else {
        const newProfile = buildProfilePayload(signedInUser.uid, {
          name: signedInUser.displayName || 'খামারি ব্যবহারকারী',
          phone: signedInUser.phoneNumber || undefined,
          email: signedInUser.email,
          avatarUrl: signedInUser.photoURL,
          role: 'farmer',
        });
        await setDoc(doc(db, 'users', signedInUser.uid), newProfile);
        setProfile(newProfile);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, userPath);
    }
  }

  async function signIn(email: string, password: string) {
    const auth = getFirebaseAuth();
    if (!auth) throw new Error('Firebase এখনো কনফিগার করা হয়নি।');
    await signInWithEmailAndPassword(auth, email, password);
  }

  async function signUp({
    name,
    phone,
    email,
    password,
    role,
  }: {
    name: string;
    phone: string;
    email: string;
    password: string;
    role: Exclude<UserRole, 'admin'>;
  }) {
    const auth = getFirebaseAuth();
    const db = getFirebaseDb();
    if (!auth || !db) throw new Error('Firebase এখনো কনফিগার করা হয়নি।');

    const credential = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(credential.user, { displayName: name });

    const newProfile = buildProfilePayload(credential.user.uid, {
      name,
      phone,
      email,
      role,
    });

    const userPath = `users/${credential.user.uid}`;
    try {
      await setDoc(doc(db, 'users', credential.user.uid), newProfile);
      setProfile(newProfile);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, userPath);
    }
  }

  async function signOut() {
    const auth = getFirebaseAuth();
    if (!auth) return;
    await firebaseSignOut(auth);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        isConfigured: isFirebaseConfigured,
        signInWithGoogle,
        signIn,
        signUp,
        signOut,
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
