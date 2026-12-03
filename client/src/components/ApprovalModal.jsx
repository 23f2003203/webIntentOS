import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';

export default function ApprovalModal({ approval, open, onClose, onSave, busy = false }) {
  const [quantity, setQuantity] = useState(1);
  const [passengers, setPassengers] = useState(2);
  const [nights, setNights] = useState(3);
  const [guests, setGuests] = useState(2);

  useEffect(() => {
    if (!approval?.exactParameters) return;
    setQuantity(approval.exactParameters.quantity || 1);
    setPassengers(approval.exactParameters.passengers || 2);
    setNights(approval.exactParameters.nights || 3);
    setGuests(approval.exactParameters.guests || 2);
  }, [approval]);

  if (!open || !approval) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (approval.actionType === 'ADD_TO_CART') onSave(approval._id, { quantity });
    else if (approval.actionType === 'SELECT_FLIGHT') onSave(approval._id, { passengers });
    else if (approval.actionType === 'SELECT_HOTEL') onSave(approval._id, { nights, guests });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#172033]/35 backdrop-blur-xs p-4">
      <div className="w-full max-w-md rounded-2xl border border-[#E8EDF4] bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-semibold text-[#172033]">Modify Approval Parameters</h3>
          <button onClick={onClose} className="text-[#94A3B8] hover:text-[#172033]">
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="mt-1 text-xs text-[#64748B]">{approval.title}</p>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {approval.actionType === 'ADD_TO_CART' && (
            <div>
              <label className="micro-label block mb-1.5">Quantity</label>
              <input
                type="number"
                min={1}
                max={20}
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
                className="os-input"
              />
            </div>
          )}

          {approval.actionType === 'SELECT_FLIGHT' && (
            <div>
              <label className="micro-label block mb-1.5">Number of Passengers</label>
              <input
                type="number"
                min={1}
                max={9}
                value={passengers}
                onChange={(e) => setPassengers(Number(e.target.value))}
                className="os-input"
              />
            </div>
          )}

          {approval.actionType === 'SELECT_HOTEL' && (
            <>
              <div>
                <label className="micro-label block mb-1.5">Nights</label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={nights}
                  onChange={(e) => setNights(Number(e.target.value))}
                  className="os-input"
                />
              </div>
              <div>
                <label className="micro-label block mb-1.5">Guests</label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={guests}
                  onChange={(e) => setGuests(Number(e.target.value))}
                  className="os-input"
                />
              </div>
            </>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="os-btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={busy} className="os-btn-primary">
              {busy ? 'Saving...' : 'Update Parameters'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
