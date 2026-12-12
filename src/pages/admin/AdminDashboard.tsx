import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Database,
  Link2,
  LogOut,
  Mail,
  ShieldCheck,
  UserCheck,
  UserPlus,
  Users,
  XCircle,
} from 'lucide-react';
import { StatusBadge } from '../../components/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import { fetchAdminOverview, logAudit } from '../../services/saathiApi';
import {
  AssignmentRow,
  AuditLogRow,
  MentorRow,
  ProfileRow,
  StudentRow,
  TeamInvitationRow,
} from '../../types/database';

const TEAM_91_TEMPLATE = [
  { name: 'Geethika Dasari', university: 'Pragati University, Andhra Pradesh' },
  { name: 'Ananya', university: 'Maharishi Markandeshwar University, Haryana' },
  { name: 'Likith', university: 'Dayananda Sagar University, Karnataka' },
  { name: 'Kruthika', university: 'Sreenidhi University, Hyderabad' },
  { name: 'Vaibhav', university: 'Bennett University, Uttar Pradesh' },
  { name: 'Sankaran', university: 'Karpagam University, Tamil Nadu' },
];

interface AdminDashboardProps {
  onGoHome: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ onGoHome }) => {
  const { profile, signOut } = useAuth();
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  const [profiles, setProfiles] = useState<ProfileRow[]>([]);
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [mentors, setMentors] = useState<MentorRow[]>([]);
  const [assignments, setAssignments] = useState<AssignmentRow[]>([]);
  const [invitations, setInvitations] = useState<TeamInvitationRow[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRow[]>([]);
  const [contactMessages, setContactMessages] = useState<
    Array<{ id: string; name: string; email: string; subject: string; message: string; created_at: string }>
  >([]);

  // Assignment form
  const [assignStudentId, setAssignStudentId] = useState('');
  const [assignMentorId, setAssignMentorId] = useState('');

  // Invite form
  const [inviteeName, setInviteeName] = useState('');
  const [inviteeUni, setInviteeUni] = useState('');
  const [inviteRole, setInviteRole] = useState<'student' | 'mentor'>('student');

  const loadData = useCallback(async () => {
    try {
      const data = await fetchAdminOverview();
      setProfiles(data.profiles);
      setStudents(data.students as StudentRow[]);
      setMentors(data.mentors as MentorRow[]);
      setAssignments(data.assignments);
      setInvitations(data.invitations as TeamInvitationRow[]);
      setAuditLogs(data.auditLogs as AuditLogRow[]);
      setContactMessages(
        data.contactMessages as Array<{
          id: string;
          name: string;
          email: string;
          subject: string;
          message: string;
          created_at: string;
        }>
      );
      if (!assignStudentId && (data.students as StudentRow[])[0]?.id) {
        setAssignStudentId((data.students as StudentRow[])[0].id);
      }
      if (!assignMentorId && (data.mentors as MentorRow[])[0]?.id) {
        setAssignMentorId((data.mentors as MentorRow[])[0].id);
      }
    } finally {
      setLoading(false);
    }
  }, [assignStudentId, assignMentorId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleMentorApproval = async (mentor: MentorRow, status: 'approved' | 'rejected') => {
    if (!supabase || !profile) return;
    await supabase
      .from('profiles')
      .update({ approval_status: status })
      .eq('id', mentor.profile_id);

    if (status === 'approved') {
      await supabase
        .from('mentors')
        .update({ approved_by: profile.id, approved_at: new Date().toISOString() })
        .eq('id', mentor.id);
    }
    await logAudit(profile.id, `mentor_${status}`, 'profiles', mentor.profile_id);
    setToast(`Mentor ${mentor.profiles?.full_name ?? ''} marked as ${status}.`);
    await loadData();
  };

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !profile || !assignStudentId || !assignMentorId) return;
    await supabase
      .from('mentor_student_assignments')
      .upsert(
        { student_id: assignStudentId, mentor_id: assignMentorId, active: true },
        { onConflict: 'mentor_id,student_id' }
      );
    await logAudit(profile.id, 'assign_student_mentor', 'mentor_student_assignments');
    setToast('Student assigned to mentor successfully.');
    await loadData();
  };

  const handleCreateInvite = async (
    name: string,
    university: string,
    role: 'student' | 'mentor'
  ) => {
    if (!supabase || !profile || !name.trim() || !university.trim()) return;
    const code = `SANKET-T91-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
    await supabase.from('team_invitations').insert({
      invite_code: code,
      invitee_name: name.trim(),
      university: university.trim(),
      intended_role: role,
    });
    await logAudit(profile.id, 'create_team_invite', 'team_invitations');
    setToast(`Generated invite code ${code} for ${name}.`);
    setInviteeName('');
    setInviteeUni('');
    await loadData();
  };

  const pendingMentors = mentors.filter((m) => m.profiles?.approval_status === 'pending');
  const approvedMentors = mentors.filter((m) => m.profiles?.approval_status === 'approved');

  return (
    <div className="min-h-screen bg-[#F7F9FC] text-slate-800">
      <header className="bg-[#204F78] text-white px-4 sm:px-8 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-white p-0.5 flex items-center justify-center shadow-sm shrink-0">
            <img
              src="/images/sanket-logo.png"
              alt="SANKET logo"
              className="w-full h-full object-contain"
            />
          </span>
          <div>
            <div className="font-heading font-bold text-lg">SANKET Administrator Console</div>
            <div className="text-xs text-[#DFF4EA]/85">
              Governance, Approvals & Team 91 Onboarding (Private student notes remain encrypted/hidden)
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              void signOut().then(() => onGoHome());
            }}
            className="px-3 py-1.5 rounded-xl bg-[#159A91] text-xs font-semibold flex items-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" /> Logout
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-8 py-8 space-y-8">
        {toast && (
          <div className="p-3.5 rounded-xl bg-[#DFF4EA] border border-[#A5DEC4] text-sm text-[#117A72] flex items-center justify-between">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" /> {toast}
            </span>
            <button onClick={() => setToast(null)} className="text-xs underline">
              Dismiss
            </button>
          </div>
        )}

        {/* KPI Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {[
            { label: 'Registered Users', value: profiles.length, icon: Users },
            { label: 'Student Accounts', value: students.length, icon: UserCheck },
            { label: 'Mentor Accounts', value: mentors.length, icon: ShieldCheck },
            { label: 'Pending Approvals', value: pendingMentors.length, icon: Activity },
            { label: 'System Health', value: isSupabaseConfigured ? 'Online' : 'Setup Needed', icon: Database },
          ].map((k) => {
            const Icon = k.icon;
            return (
              <div key={k.label} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>{k.label}</span>
                  <Icon className="w-4 h-4 text-[#159A91]" />
                </div>
                <div className="mt-2 font-heading text-2xl font-bold text-[#204F78]">{k.value}</div>
              </div>
            );
          })}
        </div>

        {loading ? (
          <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center text-sm text-slate-500">
            Loading platform administration overview...
          </div>
        ) : (
          <>
            {/* Pending Mentor Approvals */}
            <section className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
              <h2 className="font-heading text-xl font-bold text-[#204F78]">
                Mentor Account Approvals
              </h2>
              {pendingMentors.length === 0 ? (
                <p className="text-sm text-slate-500">No mentor applications pending review.</p>
              ) : (
                <div className="space-y-3">
                  {pendingMentors.map((m) => (
                    <div
                      key={m.id}
                      className="p-4 rounded-xl bg-[#FEF6E6]/60 border border-[#F5DDA9] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div>
                        <div className="font-semibold text-[#204F78]">
                          {m.profiles?.full_name} — {m.designation}
                        </div>
                        <div className="text-xs text-slate-600">
                          {m.profiles?.email} · {m.profiles?.university} ({m.profiles?.department})
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => void handleMentorApproval(m, 'approved')}
                          className="px-3.5 py-2 rounded-xl bg-[#159A91] text-white text-xs font-semibold flex items-center gap-1.5"
                        >
                          <CheckCircle2 className="w-4 h-4" /> Approve
                        </button>
                        <button
                          onClick={() => void handleMentorApproval(m, 'rejected')}
                          className="px-3.5 py-2 rounded-xl bg-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1.5"
                        >
                          <XCircle className="w-4 h-4" /> Reject
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Student-Mentor Assignments */}
            <section className="grid lg:grid-cols-12 gap-6">
              <form
                onSubmit={handleAssign}
                className="lg:col-span-5 bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4"
              >
                <div className="flex items-center gap-2 font-heading text-lg font-bold text-[#204F78]">
                  <Link2 className="w-5 h-5 text-[#2879B5]" />
                  Assign Student to Mentor
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Student</label>
                  <select
                    value={assignStudentId}
                    onChange={(e) => setAssignStudentId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    {students.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.profiles?.full_name} ({s.profiles?.department})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Approved Mentor
                  </label>
                  <select
                    value={assignMentorId}
                    onChange={(e) => setAssignMentorId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    {approvedMentors.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.profiles?.full_name} ({m.designation})
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="submit"
                  disabled={!students.length || !approvedMentors.length}
                  className="w-full py-2.5 rounded-xl bg-[#204F78] disabled:opacity-50 text-white text-sm font-semibold"
                >
                  Save Assignment
                </button>
              </form>

              <div className="lg:col-span-7 bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-3">
                <h3 className="font-heading text-lg font-bold text-[#204F78]">
                  Active Student–Mentor Pairings
                </h3>
                {assignments.map((a) => (
                  <div
                    key={a.id}
                    className="p-3.5 rounded-xl bg-[#F7F9FC] border border-slate-200 flex items-center justify-between text-xs"
                  >
                    <span>
                      <strong>{a.students?.profiles?.full_name}</strong> ({a.students?.profiles?.department})
                    </span>
                    <span className="text-[#159A91] font-semibold">
                      Mentor: {a.mentors?.profiles?.full_name}
                    </span>
                  </div>
                ))}
                {assignments.length === 0 && (
                  <p className="text-sm text-slate-500">No active assignments yet.</p>
                )}
              </div>
            </section>

            {/* Team 91 Onboarding Invitations */}
            <section className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-5">
              <div>
                <h2 className="font-heading text-xl font-bold text-[#204F78] flex items-center gap-2">
                  <UserPlus className="w-5 h-5 text-[#159A91]" />
                  Team 91 Demonstration Invitations
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Create invite codes for Team 91 members without exposing personal emails or phone numbers in frontend code.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {TEAM_91_TEMPLATE.map((m) => (
                  <button
                    key={m.name}
                    onClick={() => void handleCreateInvite(m.name, m.university, 'student')}
                    className="px-3 py-1.5 rounded-xl bg-[#E8F2FC] hover:bg-[#d7e8fa] text-[#204F78] text-xs font-semibold"
                  >
                    + Invite {m.name}
                  </button>
                ))}
              </div>

              <div className="grid sm:grid-cols-4 gap-3 pt-2 border-t border-slate-100">
                <input
                  value={inviteeName}
                  onChange={(e) => setInviteeName(e.target.value)}
                  placeholder="Invitee Name"
                  className="px-3 py-2 rounded-xl border border-slate-300 text-xs"
                />
                <input
                  value={inviteeUni}
                  onChange={(e) => setInviteeUni(e.target.value)}
                  placeholder="University"
                  className="px-3 py-2 rounded-xl border border-slate-300 text-xs"
                />
                <select
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value as 'student' | 'mentor')}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                >
                  <option value="student">Student</option>
                  <option value="mentor">Mentor</option>
                </select>
                <button
                  onClick={() => void handleCreateInvite(inviteeName, inviteeUni, inviteRole)}
                  className="px-4 py-2 rounded-xl bg-[#159A91] text-white text-xs font-semibold"
                >
                  Generate Custom Code
                </button>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {invitations.map((inv) => (
                  <div
                    key={inv.id}
                    className="p-3.5 rounded-xl bg-[#F7F9FC] border border-slate-200 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <strong className="text-[#204F78]">{inv.invitee_name}</strong>
                      <StatusBadge status={inv.claimed_by ? 'Resolved' : 'New'} />
                    </div>
                    <div className="text-slate-500">{inv.university}</div>
                    <div className="font-mono text-[11px] bg-white px-2 py-1 rounded border border-slate-200 inline-block">
                      {inv.invite_code}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Contact Messages & Audit Logs */}
            <section className="grid lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-3">
                <h3 className="font-heading text-lg font-bold text-[#204F78] flex items-center gap-2">
                  <Mail className="w-4 h-4 text-[#2879B5]" /> Contact Submissions
                </h3>
                {contactMessages.map((msg) => (
                  <div key={msg.id} className="p-3.5 rounded-xl bg-[#F7F9FC] border border-slate-200 text-xs">
                    <div className="font-semibold text-[#204F78]">
                      {msg.subject} — {msg.name} ({msg.email})
                    </div>
                    <p className="mt-1 text-slate-600">{msg.message}</p>
                  </div>
                ))}
                {contactMessages.length === 0 && (
                  <p className="text-sm text-slate-500">No contact messages submitted yet.</p>
                )}
              </div>

              <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-3">
                <h3 className="font-heading text-lg font-bold text-[#204F78]">
                  Recent Audit Trail
                </h3>
                {auditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="p-3 rounded-xl bg-[#F7F9FC] border border-slate-200 text-xs flex items-center justify-between"
                  >
                    <span>
                      <strong>{log.action}</strong> on <code>{log.target_table}</code>
                    </span>
                    <span className="text-slate-400">
                      {new Date(log.created_at).toLocaleString()}
                    </span>
                  </div>
                ))}
                {auditLogs.length === 0 && (
                  <p className="text-sm text-slate-500">Audit events appear here automatically.</p>
                )}
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
};
