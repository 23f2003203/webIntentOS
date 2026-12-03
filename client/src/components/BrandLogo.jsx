import React from 'react';

export default function BrandLogo({ compact = false }) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#5B67F1] to-[#8B5CF6] text-white shadow-sm">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.1">
          <circle cx="12" cy="12" r="8" strokeOpacity="0.9" />
          <path d="M12 7v5l3.2 2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="17.5" cy="6.5" r="1.5" fill="currentColor" stroke="none" />
        </svg>
      </div>
      {!compact && (
        <div>
          <div className="text-[15px] font-semibold tracking-[0.04em] text-[#172033]">
            WEBINTENT<span className="text-[#5B67F1]">OS</span>
          </div>
          <div className="text-[10px] font-medium tracking-[0.12em] text-[#64748B] uppercase">
            Personal Action OS
          </div>
        </div>
      )}
    </div>
  );
}
