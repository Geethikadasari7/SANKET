import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { MentorRow, ProfileRow, StudentRow } from '../types/database';

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: ProfileRow | null;
  studentRecord: StudentRow | null;
  mentorRecord: MentorRow | null;
  loading: boolean;
  profileLoading: boolean;
  profileError: string | null;
  recoveryMode: boolean;
  clearRecoveryMode: () => void;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [studentRecord, setStudentRecord] = useState<StudentRow | null>(null);
  const [mentorRecord, setMentorRecord] = useState<MentorRow | null>(null);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  const [profileLoading, setProfileLoading] = useState<boolean>(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [recoveryMode, setRecoveryMode] = useState<boolean>(false);

  const inFlightRef = useRef<{ uid: string; promise: Promise<void> } | null>(null);
  const loadedUidRef = useRef<string | null>(null);

  const loadRoleRecords = (uid: string, force = false): Promise<void> => {
    if (!supabase) return Promise.resolve();
    if (!force && inFlightRef.current?.uid === uid) {
      return inFlightRef.current.promise;
    }

    const sb = supabase;
    const isInitialForUid = loadedUidRef.current !== uid;
    if (isInitialForUid) {
      setProfileLoading(true);
    }
    setProfileError(null);

    const task = (async () => {
      try {
        let prof: ProfileRow | null = null;
        let stRow: StudentRow | null = null;
        let mtRow: MentorRow | null = null;
        let profErr: { message: string } | null = null;

        // Parallel single-round-trip queries (avoids ambiguous FK embed on mentors.approved_by)
        for (let attempt = 0; attempt < 3; attempt++) {
          const [profRes, stRes, mtRes] = await Promise.all([
            sb.from('profiles').select('*').eq('id', uid).maybeSingle(),
            sb.from('students').select('*').eq('profile_id', uid).maybeSingle(),
            sb.from('mentors').select('*').eq('profile_id', uid).maybeSingle(),
          ]);

          profErr = profRes.error;
          prof = (profRes.data as ProfileRow | null) ?? null;
          stRow = (stRes.data as StudentRow | null) ?? null;
          mtRow = (mtRes.data as MentorRow | null) ?? null;
          if (prof || profErr) break;
          await new Promise((r) => setTimeout(r, 120));
        }

        if (profErr) {
          setProfile(null);
          setStudentRecord(null);
          setMentorRecord(null);
          setProfileError(profErr.message);
          return;
        }

        if (!prof) {
          setProfile(null);
          setStudentRecord(null);
          setMentorRecord(null);
          setProfileError(
            'Your login succeeded, but no profile record was found in public.profiles. Ensure migrations have been executed in Supabase SQL Editor.'
          );
          return;
        }

        loadedUidRef.current = uid;
        setProfile(prof);
        setStudentRecord(prof.role === 'student' ? stRow : null);
        setMentorRecord(prof.role === 'mentor' ? mtRow : null);
      } finally {
        if (inFlightRef.current?.uid === uid) {
          inFlightRef.current = null;
        }
        setProfileLoading(false);
      }
    })();

    inFlightRef.current = { uid, promise: task };
    return task;
  };

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    if (window.location.hash.includes('type=recovery')) {
      setRecoveryMode(true);
    }

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setUser(data.session?.user ?? null);
      setLoading(false);
      if (data.session?.user) {
        void loadRoleRecords(data.session.user.id);
      }
    });

    const { data: sub } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (event === 'PASSWORD_RECOVERY') {
        setRecoveryMode(true);
      }
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      setLoading(false);
      if (nextSession?.user) {
        if (loadedUidRef.current !== nextSession.user.id || event === 'SIGNED_IN' || event === 'USER_UPDATED') {
          void loadRoleRecords(nextSession.user.id);
        }
      } else {
        loadedUidRef.current = null;
        setProfile(null);
        setStudentRecord(null);
        setMentorRecord(null);
      }
    });

    return () => {
      sub.subscription.unsubscribe();
    };
  }, []);

  const refreshProfile = async () => {
    if (user) {
      await loadRoleRecords(user.id, true);
    }
  };

  const signOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    loadedUidRef.current = null;
    setSession(null);
    setUser(null);
    setProfile(null);
    setStudentRecord(null);
    setMentorRecord(null);
  };

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        profile,
        studentRecord,
        mentorRecord,
        loading,
        profileLoading,
        profileError,
        recoveryMode,
        clearRecoveryMode: () => setRecoveryMode(false),
        refreshProfile,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
