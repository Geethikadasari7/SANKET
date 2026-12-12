import React from 'react';

export const ServiceNowWordmark: React.FC<{ size?: 'sm' | 'md' }> = ({ size = 'md' }) => {
  const textSize = size === 'sm' ? 'text-2xl' : 'text-3xl sm:text-[34px]';
  return (
    <span
      className={`font-heading font-extrabold tracking-[-0.03em] text-white inline-flex items-baseline leading-none select-none ${textSize}`}
      aria-label="ServiceNow"
    >
      <span>servicen</span>
      <svg
        viewBox="0 0 24 24"
        className="inline-block w-[0.58em] h-[0.58em] mx-[0.02em] translate-y-[0.04em] shrink-0"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="9" fill="none" stroke="#FFFFFF" strokeWidth="4.2" />
        <path
          d="M 6.8 18.2 A 9 9 0 1 1 17.2 18.2"
          fill="none"
          stroke="#62D84E"
          strokeWidth="4.4"
          strokeLinecap="round"
        />
        <circle cx="12" cy="13.2" r="3.4" fill="#62D84E" />
      </svg>
      <span>w</span>
      <span className="text-[#62D84E]">.</span>
    </span>
  );
};
