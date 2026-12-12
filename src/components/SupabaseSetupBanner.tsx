import React from 'react';
import { Database, AlertCircle } from 'lucide-react';
import { isSupabaseConfigured } from '../lib/supabase';

export const SupabaseSetupBanner: React.FC = () => {
  if (isSupabaseConfigured) return null;

  return (
    <div className="bg-[#FEF6E6] border-b border-[#F5DDA9] text-[#6B4600] px-4 py-3 text-xs sm:text-sm">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-start sm:items-center gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 sm:mt-0 text-[#9A6300]" />
          <div>
            <span className="font-semibold">Supabase Backend Not Yet Connected:</span> Add{' '}
            <code className="px-1.5 py-0.5 rounded bg-white/80 font-mono text-xs">
              VITE_SUPABASE_URL
            </code>{' '}
            and{' '}
            <code className="px-1.5 py-0.5 rounded bg-white/80 font-mono text-xs">
              VITE_SUPABASE_ANON_KEY
            </code>{' '}
            to <code className="font-mono text-xs">.env.local</code> and run the SQL migrations in{' '}
            <code className="font-mono text-xs">supabase/migrations/</code> to enable real-time Auth & PostgreSQL persistence.
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold bg-white/90 px-2.5 py-1 rounded-full border border-[#F5DDA9] shrink-0">
          <Database className="w-3.5 h-3.5 text-[#204F78]" />
          Live DB Mode Ready
        </span>
      </div>
    </div>
  );
};
