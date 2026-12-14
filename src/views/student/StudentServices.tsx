import React from 'react';
import {
  ArrowRight,
  BookOpen,
  Coins,
  HeartHandshake,
  Info,
  Users,
} from 'lucide-react';
import { useSanketra } from '../../context/SanketraContext';
import { SUPPORT_SERVICES } from '../../data/seedData';
import { SupportDepartment } from '../../types/sanketra';

const SERVICE_ICONS: Record<SupportDepartment, React.ComponentType<{ className?: string }>> = {
  'Academic Support': BookOpen,
  'Financial Aid': Coins,
  'Counselling & Wellbeing': HeartHandshake,
  'Student Welfare': Users,
};

export const StudentServices: React.FC = () => {
  const { setPreselectedSupportCategory, setStudentNav } = useSanketra();

  const handleRequestService = (dept: SupportDepartment) => {
    setPreselectedSupportCategory(dept);
    setStudentNav('request-support');
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-[#153F3B]">
          Explore University Support Services
        </h1>
        <p className="text-sm text-[#718078] mt-1">
          One joined-up directory across campus departments so you never have to guess where to go.
        </p>
      </div>

      <div className="rounded-2xl bg-[#EFF6F1] border border-[#A9C5AE] p-4 flex items-start gap-3 text-xs sm:text-sm text-[#263431]">
        <Info className="w-5 h-5 text-[#153F3B] shrink-0 mt-0.5" />
        <p>
          <strong>Demonstration Content Notice:</strong> Department contacts, office hours, and campus locations shown below are fictional demonstration content for SANKETRA prototype evaluation.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {SUPPORT_SERVICES.map((svc) => {
          const Icon = SERVICE_ICONS[svc.id];
          return (
            <div
              key={svc.id}
              className="bg-white rounded-3xl p-6 border border-[#DCEBE0] shadow-card flex flex-col justify-between space-y-4 hover:shadow-elevated transition"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-[#DCEBE0] flex items-center justify-center text-[#153F3B]">
                    <Icon className="w-6 h-6" />
                  </div>
                  <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#F7F5EF] text-[#718078] border border-[#DCEBE0]">
                    Demo Department
                  </span>
                </div>

                <div>
                  <h2 className="font-heading text-xl font-bold text-[#153F3B]">{svc.title}</h2>
                  <p className="text-sm text-[#263431] mt-1.5 leading-relaxed">{svc.shortDesc}</p>
                  <p className="text-xs text-[#718078] mt-2 leading-relaxed">{svc.fullDesc}</p>
                </div>

                <div className="rounded-xl bg-[#F7F5EF] p-3 text-xs space-y-1 text-[#263431]">
                  <p>
                    <span className="text-[#718078]">Demo Contact:</span>{' '}
                    <strong>{svc.contactPerson}</strong>
                  </p>
                  <p>
                    <span className="text-[#718078]">Hours:</span> {svc.officeHours}
                  </p>
                  <p>
                    <span className="text-[#718078]">Location:</span> {svc.location}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleRequestService(svc.id)}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#153F3B] hover:bg-[#1F5650] text-white font-semibold text-sm transition"
              >
                <span>Request Support</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
