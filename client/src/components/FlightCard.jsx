import React from 'react';
import { Plane, Luggage, Clock, Check } from 'lucide-react';
import { formatINR } from '../utils/formatters';

export default function FlightCard({
  flight,
  passengers = 1,
  onSelect,
  selected = false,
  actionLabel = 'Select Flight',
}) {
  const totalCost = flight.totalFlightCost || flight.price * passengers;

  return (
    <div
      className={`os-card p-5 transition-all ${
        selected ? 'border-[#5B67F1] ring-2 ring-[#5B67F1]/15' : 'hover:border-[#D5DFEE]'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
            <Plane className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="text-sm font-semibold text-[#172033]">{flight.airline}</h4>
              <span className="rounded-md bg-[#F1F5F9] px-2 py-0.5 text-[10px] font-mono font-medium text-[#475569]">
                {flight.flightNumber}
              </span>
              <span className="rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-medium text-amber-700">
                Simulated
              </span>
            </div>
            <p className="text-xs text-[#64748B] mt-0.5">{flight.fareType}</p>
          </div>
        </div>

        <div className="flex items-center gap-6">
          <div className="text-center">
            <p className="text-base font-semibold text-[#172033]">{flight.departureTime}</p>
            <p className="text-[11px] font-medium text-[#64748B]">
              {flight.fromCity} ({flight.fromCode})
            </p>
          </div>
          <div className="text-center px-2">
            <p className="text-[11px] text-[#64748B] flex items-center gap-1 justify-center">
              <Clock className="h-3 w-3" />
              {flight.duration}
            </p>
            <div className="my-1 h-px w-16 bg-[#CBD5E1]" />
            <p className="text-[10px] text-emerald-600 font-medium">
              {flight.stops === 0 ? 'Non-stop' : `${flight.stops} stop`}
            </p>
          </div>
          <div className="text-center">
            <p className="text-base font-semibold text-[#172033]">{flight.arrivalTime}</p>
            <p className="text-[11px] font-medium text-[#64748B]">
              {flight.toCity} ({flight.toCode})
            </p>
          </div>
        </div>

        <div className="text-right ml-auto">
          <p className="text-lg font-semibold text-[#172033]">{formatINR(totalCost)}</p>
          <p className="text-[11px] text-[#64748B]">
            {formatINR(flight.price)} × {passengers} pax
          </p>
          {onSelect && (
            <button
              onClick={() => onSelect(flight)}
              className={`mt-2 text-xs px-4 py-1.5 ${
                selected ? 'os-btn-accent' : 'os-btn-primary'
              }`}
            >
              {selected && <Check className="h-3.5 w-3.5" />}
              {selected ? 'Selected' : actionLabel}
            </button>
          )}
        </div>
      </div>

      <div className="mt-3 pt-3 border-t border-[#F1F5F9] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#64748B]">
        <span className="flex items-center gap-1.5">
          <Luggage className="h-3.5 w-3.5" />
          {flight.baggageAllowance}
        </span>
        <span>{flight.seatAvailability} seats left (Simulated)</span>
      </div>
    </div>
  );
}
