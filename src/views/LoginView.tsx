import React, { useState } from 'react';
import {
  ArrowRight,
  GraduationCap,
  Lock,
  UserCheck,
} from 'lucide-react';
import { useSanketra } from '../context/SanketraContext';
import { Navbar } from '../components/Navbar';

export const LoginView: React.FC<{ role: 'student' | 'mentor' }> = ({ role }) => {
  const { state, loginAsStudent, loginAsMentor } = useSanketra();

  const [selectedStudentId, setSelectedStudentId] = useState(
    state.activeStudentId || 'STU2026-001'
  );
  const [passcode, setPasscode] = useState('demo2026');
  const [mentorEmail, setMentorEmail] = useState('priya.menon@university.demo');

  const isStudent = role === 'student';
  const selectedStudent =
    state.students.find((s) => s.id === selectedStudentId) ?? state.students[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isStudent) {
      loginAsStudent(selectedStudentId);
    } else {
      loginAsMentor();
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#263431]">
      <Navbar />

      <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div
          className={`w-full max-w-md bg-white rounded-3xl p-7 sm:p-9 border border-slate-200 border-t-4 ${
            isStudent ? 'border-t-[#0D9488]' : 'border-t-[#1F4E79]'
          } shadow-lg space-y-6`}
        >
          <div className="text-center space-y-2">
            <div
              className={`w-14 h-14 rounded-2xl mx-auto flex items-center justify-center ${
                isStudent ? 'bg-[#E4F7F4] text-[#0D9488]' : 'bg-[#E8F2FC] text-[#1F4E79]'
              }`}
            >
              {isStudent ? (
                <GraduationCap className="w-7 h-7" />
              ) : (
                <UserCheck className="w-7 h-7" />
              )}
            </div>
            <h1 className="font-heading text-2xl font-bold text-[#1F4E79]">
              {isStudent ? 'Student Sign In' : 'Mentor Sign In'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500">
              {isStudent
                ? 'Choose your fictional demo student account to enter.'
                : 'Enter the faculty mentor workspace to review student alerts.'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {isStudent ? (
              <>
                <label className="block space-y-1.5 text-xs font-semibold text-[#1F4E79]">
                  <span>Select Demo Student Account</span>
                  <select
                    value={selectedStudentId}
                    onChange={(e) => setSelectedStudentId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-[#1F4E79] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                  >
                    {state.students.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.name} · {st.id} ({st.programme})
                      </option>
                    ))}
                  </select>
                </label>

                <div className="rounded-2xl bg-[#E4F7F4]/60 border border-[#A7E5DF] p-3.5 text-xs space-y-1">
                  <p className="font-semibold text-[#0D9488]">
                    Signing in as: {selectedStudent.name}
                  </p>
                  <p className="text-slate-600">
                    {selectedStudent.year} · {selectedStudent.programme} · Mentor:{' '}
                    {selectedStudent.mentorName}
                  </p>
                </div>
              </>
            ) : (
              <>
                <label className="block space-y-1.5 text-xs font-semibold text-[#1F4E79]">
                  <span>Mentor University Email (Demo)</span>
                  <input
                    type="email"
                    required
                    value={mentorEmail}
                    onChange={(e) => setMentorEmail(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-normal text-[#263431] focus:outline-none focus:ring-2 focus:ring-[#1F4E79]"
                  />
                </label>

                <div className="rounded-2xl bg-[#E8F2FC]/80 border border-[#BBD6F2] p-3.5 text-xs space-y-1">
                  <p className="font-semibold text-[#1F4E79]">
                    Mentor Account: Priya Menon
                  </p>
                  <p className="text-slate-600">
                    Faculty Mentor · Assigned to {state.students.length} fictional demo students
                  </p>
                </div>
              </>
            )}

            <label className="block space-y-1.5 text-xs font-semibold text-[#1F4E79]">
              <span>Demo Passcode (Prefilled)</span>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="password"
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3.5 py-2.5 text-sm font-normal text-[#263431]"
                />
              </div>
            </label>

            <button
              type="submit"
              className={`w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-2xl text-white font-heading font-semibold text-sm shadow-sm transition ${
                isStudent
                  ? 'bg-[#0D9488] hover:bg-[#0b7e73]'
                  : 'bg-[#1F4E79] hover:bg-[#173c5e]'
              }`}
            >
              <span>
                {isStudent
                  ? `Continue as ${selectedStudent.name.split(' ')[0]}`
                  : 'Sign In as Mentor (Priya Menon)'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <p className="text-center text-[11px] text-slate-500">
            Demo Login Only · No real university credentials or personal records are used.
          </p>
        </div>
      </main>
    </div>
  );
};
