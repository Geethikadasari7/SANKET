import React from 'react';
import { Bell, Calendar, CheckCircle2, FileHeart, Send, UserCheck } from 'lucide-react';
import { useSanketra } from '../../context/SanketraContext';

export const StudentNotifications: React.FC = () => {
  const { state, activeStudent, markStudentNotificationRead, setStudentNav } = useSanketra();
  const list = state.studentNotifications.filter((n) => n.studentId === activeStudent.id);

  const iconFor = (type: string) => {
    switch (type) {
      case 'checkin':
        return FileHeart;
      case 'referral':
        return Send;
      case 'appointment':
        return Calendar;
      case 'followup':
        return CheckCircle2;
      default:
        return UserCheck;
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-[#153F3B]">
          Student Notifications
        </h1>
        <p className="text-sm text-[#718078] mt-1">
          Check-in confirmations, mentor outreach, referral progress, and upcoming appointments.
        </p>
      </div>

      {list.length === 0 ? (
        <div className="bg-white rounded-2xl p-8 border border-[#DCEBE0] text-center space-y-2">
          <Bell className="w-8 h-8 text-[#A9C5AE] mx-auto" />
          <p className="font-heading font-semibold text-[#153F3B]">You're all caught up</p>
          <p className="text-sm text-[#718078]">
            Updates appear here when you submit a check-in or when your mentor records next steps.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {list.map((notif) => {
            const Icon = iconFor(notif.type);
            return (
              <div
                key={notif.id}
                className={`rounded-2xl p-4 sm:p-5 border shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition ${
                  notif.read
                    ? 'bg-white border-[#DCEBE0]'
                    : 'bg-[#EFF6F1] border-[#A9C5AE]'
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-[#153F3B] text-white flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-heading font-semibold text-sm sm:text-base text-[#153F3B]">
                        {notif.title}
                      </h2>
                      {!notif.read && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#153F3B] text-white">
                          NEW
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-[#263431]">{notif.message}</p>
                    <p className="text-xs text-[#718078]">{notif.timestamp}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {!notif.read && (
                    <button
                      type="button"
                      onClick={() => markStudentNotificationRead(notif.id)}
                      className="px-3 py-1.5 rounded-xl text-xs font-semibold border border-[#153F3B]/25 text-[#153F3B] bg-white hover:bg-[#DCEBE0]/50 transition"
                    >
                      Mark Read
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      markStudentNotificationRead(notif.id);
                      setStudentNav('journey');
                    }}
                    className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#153F3B] text-white hover:bg-[#1F5650] transition"
                  >
                    View Journey
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
