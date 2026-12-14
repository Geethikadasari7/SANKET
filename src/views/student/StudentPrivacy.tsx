import React from 'react';
import { Eye, Lock, ShieldCheck } from 'lucide-react';
import { useSanketra } from '../../context/SanketraContext';
import { ConsentSettings } from '../../types/sanketra';

const CONSENT_ITEMS: Array<{
  key: keyof ConsentSettings;
  title: string;
  plainExplanation: string;
  whoSeesIt: string;
}> = [
  {
    key: 'voluntaryCheckIns',
    title: '1. Voluntary Wellbeing Check-ins',
    plainExplanation:
      'Allows saving mood and concern check-ins in your personal journal. Turning this off keeps direct Support Requests open.',
    whoSeesIt: 'Stored locally for you unless sharing below is enabled.',
  },
  {
    key: 'shareCheckInWithMentor',
    title: '2. Share Check-in Details with Assigned Mentor',
    plainExplanation:
      'Lets Priya Menon see what concerns you shared so they can prepare a supportive 1-on-1 conversation.',
    whoSeesIt: 'Your assigned mentor only.',
  },
  {
    key: 'authorisedEngagementTrends',
    title: '3. Authorised Academic Engagement Trends (Personal Baseline)',
    plainExplanation:
      'Compares attendance, assignment submissions, and mentoring sessions against your own earlier baseline—never peer rankings.',
    whoSeesIt: 'You and your assigned mentor (if a meaningful drop occurs).',
  },
  {
    key: 'supportNotifications',
    title: '4. Support & Appointment Notifications',
    plainExplanation:
      'Shows helpful updates when your mentor responds, creates a referral, or books a session.',
    whoSeesIt: 'Your Support Progress view.',
  },
  {
    key: 'aggregatedInsights',
    title: '5. Optional Aggregated University Insights',
    plainExplanation:
      'Contributes anonymous group totals so campus teams spot bottlenecks. Never includes your name or ID.',
    whoSeesIt: 'University coordinators (totals only).',
  },
];

export const StudentPrivacy: React.FC = () => {
  const { activeStudent, updateConsent } = useSanketra();

  const withdrawAll = () => {
    (Object.keys(activeStudent.consent) as Array<keyof ConsentSettings>).forEach((k) => {
      updateConsent(k, false);
    });
  };

  const restoreAll = () => {
    (Object.keys(activeStudent.consent) as Array<keyof ConsentSettings>).forEach((k) => {
      updateConsent(k, true);
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-bold text-[#1F4E79]">
            Privacy & Consent Centre
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            You stay in full control of what is shared, why, and with whom.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={withdrawAll}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition"
          >
            Pause All Optional
          </button>
          <button
            type="button"
            onClick={restoreAll}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#1F4E79] text-white hover:bg-[#173c5e] transition"
          >
            Enable Recommended
          </button>
        </div>
      </div>

      <div className="rounded-2xl bg-[#E4F7F4] border border-[#A7E5DF] p-5 flex items-start gap-3.5">
        <ShieldCheck className="w-6 h-6 text-[#0D9488] shrink-0 mt-0.5" />
        <div className="space-y-1 text-sm">
          <p className="font-heading font-semibold text-[#1F4E79]">
            Support Is Never Conditional on Optional Analytics
          </p>
          <p className="text-slate-700 text-xs sm:text-sm leading-relaxed">
            Even if you pause engagement trends or aggregated analytics, you can still use{' '}
            <strong>Check-in & Help</strong> anytime. SANKETRA never monitors private messages or personal devices.
          </p>
        </div>
      </div>

      <div className="space-y-3.5">
        {CONSENT_ITEMS.map((item) => {
          const enabled = activeStudent.consent[item.key];
          return (
            <div
              key={item.key}
              className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1.5 flex-1">
                <div className="flex items-center gap-2">
                  <h2 className="font-heading font-semibold text-[#1F4E79] text-base">
                    {item.title}
                  </h2>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                      enabled
                        ? 'bg-[#E6F4EA] text-[#16A05D]'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {enabled ? 'Active' : 'Paused'}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {item.plainExplanation}
                </p>
                <p className="text-xs text-slate-500 flex items-center gap-1.5 pt-0.5">
                  <Eye className="w-3.5 h-3.5 text-[#1F4E79]" />
                  <span>
                    <strong>Shared with:</strong> {item.whoSeesIt}
                  </span>
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={enabled}
                onClick={() => updateConsent(item.key, !enabled)}
                className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-[#0D9488] ${
                  enabled ? 'bg-[#0D9488]' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`inline-block h-6 w-6 transform rounded-full bg-white shadow transition duration-200 ${
                    enabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          );
        })}
      </div>

      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-2.5">
        <div className="flex items-center gap-2 text-[#1F4E79]">
          <Lock className="w-4 h-4" />
          <h3 className="font-heading font-semibold text-sm">
            What {activeStudent.mentorName} Can Currently See (Live Preview)
          </h3>
        </div>
        <ul className="text-xs sm:text-sm text-slate-600 space-y-1 list-disc pl-5">
          <li>
            Academic engagement trends vs. baseline:{' '}
            <strong>{activeStudent.consent.authorisedEngagementTrends ? 'Visible' : 'Hidden'}</strong>
          </li>
          <li>
            Your mood & voluntary check-in notes:{' '}
            <strong>
              {activeStudent.consent.shareCheckInWithMentor
                ? 'Visible when submitted'
                : 'Hidden (only direct contact requests notify mentor)'}
            </strong>
          </li>
          <li>
            Anonymous university-wide trends:{' '}
            <strong>{activeStudent.consent.aggregatedInsights ? 'Included anonymously' : 'Opted out'}</strong>
          </li>
        </ul>
      </div>
    </div>
  );
};
