import React from 'react';
import { Shield, X } from 'lucide-react';

interface LegalModalProps {
  openTab: 'privacy' | 'terms' | null;
  onClose: () => void;
}

export const LegalModal: React.FC<LegalModalProps> = ({ openTab, onClose }) => {
  if (!openTab) return null;

  return (
    <div className="fixed inset-0 z-50 bg-[#204F78]/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto shadow-2xl border border-slate-200 p-6 sm:p-8">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#DFF4EA] text-[#159A91] flex items-center justify-center">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-heading font-bold text-lg text-[#204F78]">
                {openTab === 'privacy'
                  ? 'SANKETRA Privacy & Consent Policy'
                  : 'SANKETRA Terms of Use'}
              </h2>
              <p className="text-xs text-slate-500">
                Student Wellbeing Early Intervention Companion — Team 91 Prototype
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {openTab === 'privacy' ? (
          <div className="mt-5 space-y-4 text-sm text-slate-700 leading-relaxed">
            <section>
              <h3 className="font-semibold text-[#204F78]">1. Student-Controlled Privacy & Consent</h3>
              <p className="mt-1">
                Students control whether they participate in voluntary check-ins, whether authorised academic or attendance trend comparisons are visible, and whether check-in mood summaries are shared with their assigned mentor. Private personal journal notes remain hidden from mentors and administrators by default.
              </p>
            </section>
            <section>
              <h3 className="font-semibold text-[#204F78]">2. Non-Diagnostic Human-First Principle</h3>
              <p className="mt-1">
                SANKETRA does not generate medical diagnoses, clinical labels, or punitive student risk scores. Personal Baseline Intelligence uses transparent rules comparing a student only with their own historical pattern so human mentors can offer timely support conversations.
              </p>
            </section>
            <section className="p-4 rounded-xl bg-[#F0E8F8] border border-[#D8C5EC] text-[#204F78]">
              <h3 className="font-semibold">3. Important Safeguarding Notice</h3>
              <p className="mt-1 text-xs sm:text-sm">
                While SANKETRA protects routine confidentiality through strict role-based database permissions, we cannot promise absolute confidentiality in situations where a student clearly discloses immediate harm or where an urgent safeguarding escalation is required under institutional duty-of-care protocols.
              </p>
            </section>
            <section>
              <h3 className="font-semibold text-[#204F78]">4. Revocability & Audit Accountability</h3>
              <p className="mt-1">
                Optional permissions can be reviewed or revoked at any time in the Student Privacy & Consent centre. Sensitive mentor actions (reviews, referrals, status updates) are recorded in secure audit logs.
              </p>
            </section>
          </div>
        ) : (
          <div className="mt-5 space-y-4 text-sm text-slate-700 leading-relaxed">
            <section>
              <h3 className="font-semibold text-[#204F78]">1. Purpose of This Prototype</h3>
              <p className="mt-1">
                SANKETRA is developed by Team 91 for ServiceNow Co-Innovation Day 2026 to demonstrate early student support identification and mentor coordination workflows.
              </p>
            </section>
            <section>
              <h3 className="font-semibold text-[#204F78]">2. Synthetic Demonstration Data</h3>
              <p className="mt-1">
                Any baseline demonstration engagement records generated via the demo seed function represent fictional synthetic records and do not reflect live university SIS/ERP feeds or real clinical records.
              </p>
            </section>
            <section>
              <h3 className="font-semibold text-[#204F78]">3. Account & Role Integrity</h3>
              <p className="mt-1">
                Mentor and Administrator privileges cannot be self-assigned. Mentor registrations require institutional verification and administrator approval before accessing assigned student records.
              </p>
            </section>
          </div>
        )}

        <div className="mt-6 pt-4 border-t border-slate-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-[#204F78] text-white text-sm font-semibold hover:bg-[#1a4265]"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
