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
  isDemoSession: boolean;
  loading: boolean;
  profileLoading: boolean;
  profileError: string | null;
  recoveryMode: boolean;
  clearRecoveryMode: () => void;
  refreshProfile: () => Promise<void>;
  enterDemoSession: (role: 'student' | 'mentor', email: string) => void;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [studentRecord, setStudentRecord] = useState<StudentRow | null>(null);
  const [mentorRecord, setMentorRecord] = useState<MentorRow | null>(null);
  const [isDemoSession, setIsDemoSession] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  const [profileLoading, setProfileLoading] = useState<boolean>(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [recoveryMode, setRecoveryMode] = useState<boolean>(false);

  const inFlightRef = useRef<{ uid: string; promise: Promise<void> } | null>(null);
  const loadedUidRef = useRef<string | null>(null);
  const demoSessionRef = useRef<boolean>(false);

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
      if (!nextSession?.user && demoSessionRef.current) {
        return;
      }
      if (nextSession?.user) {
        demoSessionRef.current = false;
        setIsDemoSession(false);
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
    if (isDemoSession) return;
    if (user) {
      await loadRoleRecords(user.id, true);
    }
  };

  const enterDemoSession = (role: 'student' | 'mentor', rawEmail: string) => {
    const cleanEmail = rawEmail.trim() || (role === 'mentor' ? 'priya.mentor@sanketra.edu' : 'rahul.sharma@sanketra.edu');
    const nowIso = new Date().toISOString();
    const demoUid = role === 'mentor' ? 'demo-user-mentor' : 'demo-user-student';
    const demoUser = {
      id: demoUid,
      email: cleanEmail,
      app_metadata: {},
      user_metadata: { requested_role: role },
      aud: 'authenticated',
      created_at: nowIso,
    } as unknown as User;

    const demoProfile: ProfileRow = {
      id: role === 'mentor' ? 'demo-prof-mentor-priya' : 'demo-prof-rahul',
      role,
      requested_role: role,
      approval_status: 'approved',
      full_name: role === 'mentor' ? 'Priya Menon' : 'Rahul Sharma',
      email: cleanEmail,
      phone: '+91 98765 43210',
      university: 'SANKETRA Demo University',
      department: 'Computer Science',
      is_demo: true,
      created_at: nowIso,
      updated_at: nowIso,
    };

    demoSessionRef.current = true;
    loadedUidRef.current = demoUid;
    setIsDemoSession(true);
    setProfileError(null);
    setSession(null);
    setUser(demoUser);
    setProfile(demoProfile);
    if (role === 'mentor') {
      setStudentRecord(null);
      setMentorRecord({
        id: 'demo-mentor-priya',
        profile_id: demoProfile.id,
        designation: 'Faculty Mentor',
        institution_verified: true,
        approved_by: null,
        approved_at: nowIso,
      });
    } else {
      setMentorRecord(null);
      setStudentRecord({
        id: 'demo-stu-rahul',
        profile_id: demoProfile.id,
        student_code: 'STU2026-001',
        year_of_study: 'Second Year',
        preferred_language: 'English',
        is_demo: true,
        created_at: nowIso,
      });
    }
  };

  const signOut = async () => {
    const wasDemo = isDemoSession;
    demoSessionRef.current = false;
    setIsDemoSession(false);
    loadedUidRef.current = null;
    setSession(null);
    setUser(null);
    setProfile(null);
    setStudentRecord(null);
    setMentorRecord(null);
    if (!wasDemo && supabase) {
      await supabase.auth.signOut();
    }
  };

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        profile,
        studentRecord,
        mentorRecord,
        isDemoSession,
        loading,
        profileLoading,
        profileError,
        recoveryMode,
        clearRecoveryMode: () => setRecoveryMode(false),
        refreshProfile,
        enterDemoSession,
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
