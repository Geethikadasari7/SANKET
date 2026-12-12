import React, { createContext, useContext, useEffect, useState } from 'react';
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

  const loadRoleRecords = async (uid: string) => {
    if (!supabase) return;
    setProfileLoading(true);
    setProfileError(null);
    try {
      const { data: prof, error: profErr } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', uid)
        .maybeSingle();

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
          'Your login succeeded, but no profile record was found in public.profiles. Make sure you ran migrations 001–003 in Supabase SQL Editor and registered after running them.'
        );
        return;
      }

      const typedProf = prof as ProfileRow;
      setProfile(typedProf);

      if (typedProf.role === 'student') {
        const { data: st } = await supabase
          .from('students')
          .select('*')
          .eq('profile_id', uid)
          .maybeSingle();
        setStudentRecord((st as StudentRow) ?? null);
        setMentorRecord(null);
      } else if (typedProf.role === 'mentor') {
        const { data: mt } = await supabase
          .from('mentors')
          .select('*')
          .eq('profile_id', uid)
          .maybeSingle();
        setMentorRecord((mt as MentorRow) ?? null);
        setStudentRecord(null);
      } else {
        setStudentRecord(null);
        setMentorRecord(null);
      }
    } finally {
      setProfileLoading(false);
    }
  };

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    // Check URL hash for Supabase PASSWORD_RECOVERY redirect
    if (window.location.hash.includes('type=recovery')) {
      setRecoveryMode(true);
    }

    supabase.auth.getSession().then(async ({ data }) => {
      setSession(data.session);
      setUser(data.session?.user ?? null);
      if (data.session?.user) {
        await loadRoleRecords(data.session.user.id);
      }
      setLoading(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange(async (event, nextSession) => {
      if (event === 'PASSWORD_RECOVERY') {
        setRecoveryMode(true);
      }
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      if (nextSession?.user) {
        await loadRoleRecords(nextSession.user.id);
      } else {
        setProfile(null);
        setStudentRecord(null);
        setMentorRecord(null);
      }
      setLoading(false);
    });

    return () => {
      sub.subscription.unsubscribe();
    };
  }, []);

  const refreshProfile = async () => {
    if (user) {
      await loadRoleRecords(user.id);
    }
  };

  const signOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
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
