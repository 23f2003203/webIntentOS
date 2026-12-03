import React from 'react';
import { CheckCircle2, Plane, Building2, CreditCard } from 'lucide-react';
import { formatINR } from '../utils/formatters';

export default function BookingSummary({ workflow, walletBalance, onPreparePayment, busy = false }) {
  const flightSel = workflow?.selections?.flight;
  const hotelSel = workflow?.selections?.hotel;
  const finalResult = workflow?.finalResult;

  if (!flightSel && !hotelSel && !finalResult) return null;

  const flightCost = flightSel ? Number(flightSel.totalFlightCost) : 0;
  const hotelCost = hotelSel ? Number(hotelSel.totalHotelCost) : 0;
  const totalCost = flightCost + hotelCost;

  return (
    <div className="os-card p-5 border-[#5B67F1]/25 bg-gradient-to-br from-white to-[#F6F8FF]">
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E8EDF4]">
        <div>
          <p className="micro-label">Trip & Booking Summary</p>
          <h3 className="text-sm font-semibold text-[#172033] mt-0.5">
            {finalResult?.transactionId ? 'Verified Simulated Itinerary' : 'Selected Itinerary (Simulated)'}
          </h3>
        </div>
        {finalResult?.transactionId && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-semibold text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Verified & Confirmed
          </span>
        )}
      </div>

      <div className="mt-4 space-y-3 text-xs">
        {flightSel && (
          <div className="flex items-center justify-between rounded-xl bg-white border border-[#E8EDF4] p-3">
            <div className="flex items-center gap-2.5">
              <Plane className="h-4 w-4 text-sky-600" />
              <div>
                <p className="font-semibold text-[#172033]">
                  {flightSel.airline} ({flightSel.flightNumber})
                </p>
                <p className="text-[#64748B]">
                  {flightSel.fromCity} → {flightSel.toCity} • {flightSel.passengers} passenger(s)
                </p>
              </div>
            </div>
            <span className="font-semibold text-[#172033]">{formatINR(flightCost)}</span>
          </div>
        )}

        {hotelSel && (
          <div className="flex items-center justify-between rounded-xl bg-white border border-[#E8EDF4] p-3">
            <div className="flex items-center gap-2.5">
              <Building2 className="h-4 w-4 text-[#8B5CF6]" />
              <div>
                <p className="font-semibold text-[#172033]">{hotelSel.hotelName}</p>
                <p className="text-[#64748B]">
                  {hotelSel.roomType} • {hotelSel.nights} night(s) • {hotelSel.guests} guest(s)
                </p>
              </div>
            </div>
            <span className="font-semibold text-[#172033]">{formatINR(hotelCost)}</span>
          </div>
        )}
      </div>

      {totalCost > 0 && (
        <div className="mt-4 pt-3 border-t border-[#E8EDF4] flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs text-[#64748B]">
              Total Estimated Cost • Wallet Balance: <strong className="text-[#172033]">{formatINR(walletBalance)}</strong>
            </p>
            <p className="text-xl font-semibold text-[#172033] mt-0.5">{formatINR(totalCost)}</p>
          </div>

          {!finalResult?.transactionId && onPreparePayment && (
            <button onClick={onPreparePayment} disabled={busy} className="os-btn-accent text-xs">
              <CreditCard className="h-3.5 w-3.5" />
              {busy ? 'Preparing...' : 'Prepare Payment Approval'}
            </button>
          )}
        </div>
      )}

      {finalResult?.transactionId && (
        <div className="mt-4 rounded-xl bg-emerald-50/80 border border-emerald-200 p-3 text-xs text-emerald-900 space-y-1">
          <p>
            <strong>Transaction ID:</strong> <span className="font-mono">{finalResult.transactionId}</span>
          </p>
          <p>
            <strong>Amount Debited:</strong> {formatINR(finalResult.amountPaid)} •{' '}
            <strong>Remaining Balance:</strong> {formatINR(finalResult.remainingWalletBalance)}
          </p>
          {finalResult.bookingsAndOrders?.map((b, i) => (
            <p key={i}>
              <strong>{b.kind}:</strong> Ref <span className="font-mono">{b.bookingRef || b.orderNumber}</span> ({b.status})
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
