import React from 'react';
import { Star, MapPin, Check } from 'lucide-react';
import SafeImage from './SafeImage';
import { formatINR } from '../utils/formatters';

export default function HotelCard({
  hotel,
  nights = 3,
  onSelect,
  selected = false,
  actionLabel = 'Select Hotel',
}) {
  const totalCost = hotel.totalHotelCost || hotel.pricePerNight * nights;

  return (
    <div
      className={`os-card overflow-hidden flex flex-col sm:flex-row transition-all ${
        selected ? 'border-[#5B67F1] ring-2 ring-[#5B67F1]/15' : 'hover:border-[#D5DFEE]'
      }`}
    >
      <div className="sm:w-52 h-44 sm:h-auto bg-[#F8FAFC] shrink-0 relative">
        <SafeImage src={hotel.image} alt={hotel.name} className="h-full w-full object-cover" />
        <span className="absolute top-3 left-3 rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
          Simulated
        </span>
      </div>

      <div className="flex-1 p-5 flex flex-col justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h4 className="text-sm font-semibold text-[#172033]">{hotel.name}</h4>
              <p className="text-xs text-[#64748B] flex items-center gap-1 mt-0.5">
                <MapPin className="h-3 w-3" />
                {hotel.location} • {hotel.city}
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
              <Star className="h-3 w-3 fill-emerald-600 text-emerald-600" />
              {hotel.rating}
            </span>
          </div>

          <p className="mt-2 text-xs text-[#64748B] line-clamp-2">{hotel.description}</p>

          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {(hotel.amenities || []).slice(0, 4).map((a, idx) => (
              <span
                key={idx}
                className="rounded-md bg-[#F8FAFC] border border-[#E8EDF4] px-2 py-0.5 text-[10px] text-[#475569]"
              >
                {a}
              </span>
            ))}
          </div>
        </div>

        <div className="pt-3 border-t border-[#F1F5F9] flex flex-wrap items-center justify-between gap-3">
          <div className="text-[11px] text-[#64748B]">{hotel.cancellationPolicy}</div>
          <div className="flex items-center gap-4 ml-auto">
            <div className="text-right">
              <p className="text-base font-semibold text-[#172033]">{formatINR(totalCost)}</p>
              <p className="text-[11px] text-[#64748B]">
                {formatINR(hotel.pricePerNight)}/night × {nights} nights
              </p>
            </div>
            {onSelect && (
              <button
                onClick={() => onSelect(hotel)}
                className={`text-xs px-4 py-2 ${selected ? 'os-btn-accent' : 'os-btn-primary'}`}
              >
                {selected && <Check className="h-3.5 w-3.5" />}
                {selected ? 'Selected' : actionLabel}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
