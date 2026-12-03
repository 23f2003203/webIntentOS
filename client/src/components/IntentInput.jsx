import React, { useState } from 'react';
import { Sparkles, Send, Mic, Loader2 } from 'lucide-react';

const DEFAULT_SUGGESTIONS = [
  'Plan a three-day trip from Delhi to Goa for two people. Find suitable flights and hotels, compare the options, and calculate the total cost.',
  'Find me a smartphone under ₹30,000 with at least 256GB storage, compare the best options, and add my preferred choice to the cart.',
  'Find the best laptop under ₹80,000 with 16GB RAM and 512GB SSD.',
  'Compare hotels in Mumbai.',
  'Check my recent transactions.',
];

export default function IntentInput({
  onSubmit,
  loading = false,
  suggestions = DEFAULT_SUGGESTIONS,
  initialValue = '',
  compact = false,
}) {
  const [value, setValue] = useState(initialValue);

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    if (!value.trim() || loading) return;
    await onSubmit(value.trim());
  };

  return (
    <div className="os-card p-5 sm:p-6 bg-gradient-to-br from-white via-white to-[#F8FAFF]">
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-[#5B67F1]/10 text-[#5B67F1]">
            <Sparkles className="h-3.5 w-3.5" />
          </span>
          <span className="micro-label">Natural Language Action Console</span>
        </div>
        <span className="hidden sm:inline-block text-[11px] text-[#64748B]">
          Supervisor + 4 Specialized Agents
        </span>
      </div>

      <form onSubmit={handleFormSubmit} className="relative">
        <textarea
          rows={compact ? 2 : 3}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleFormSubmit(e);
            }
          }}
          placeholder="Tell WebIntentOS what you want to do..."
          className="w-full resize-none rounded-2xl border border-[#E8EDF4] bg-[#F8FAFC] px-4 py-3.5 pr-36 text-sm text-[#172033] placeholder-[#94A3B8] focus:border-[#5B67F1] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#5B67F1]/15 transition-all"
        />

        <div className="absolute bottom-3 right-3 flex items-center gap-2">
          <button
            type="button"
            disabled
            title="Voice input coming soon (not yet active)"
            aria-label="Voice input coming soon"
            className="h-9 w-9 rounded-full border border-[#E8EDF4] bg-white/80 text-[#CBD5E1] flex items-center justify-center cursor-not-allowed opacity-60"
          >
            <Mic className="h-4 w-4" />
          </button>

          <button
            type="submit"
            disabled={loading || !value.trim()}
            className="os-btn-primary h-9 px-4 text-xs sm:text-sm"
          >
            {loading ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Orchestrating
              </>
            ) : (
              <>
                <span>Execute</span>
                <Send className="h-3.5 w-3.5" />
              </>
            )}
          </button>
        </div>
      </form>

      {suggestions?.length > 0 && (
        <div className="mt-3.5 flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-medium text-[#64748B]">Try:</span>
          {suggestions.map((s, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setValue(s)}
              className="rounded-full border border-[#E8EDF4] bg-white px-3 py-1 text-left text-[11px] text-[#475569] hover:border-[#5B67F1]/40 hover:text-[#5B67F1] transition-colors line-clamp-1 max-w-xs"
            >
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
