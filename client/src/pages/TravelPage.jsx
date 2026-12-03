import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plane, Building2, Search, Ticket, AlertTriangle } from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import FlightCard from '../components/FlightCard';
import HotelCard from '../components/HotelCard';
import LoadingState from '../components/LoadingState';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import { formatINR, formatDateTime } from '../utils/formatters';

const CITIES = ['All', 'Delhi', 'Mumbai', 'Goa', 'Bangalore', 'Hyderabad', 'Chennai'];

export default function TravelPage() {
  const [tab, setTab] = useState('flights'); // 'flights' | 'hotels' | 'bookings'
  const [flights, setFlights] = useState([]);
  const [hotels, setHotels] = useState([]);
  const [bookings, setBookings] = useState([]);

  // Flight search filters
  const [fromCity, setFromCity] = useState('All');
  const [toCity, setToCity] = useState('All');
  const [departureDate, setDepartureDate] = useState('2026-12-15');
  const [passengers, setPassengers] = useState(2);

  // Hotel search filters
  const [hotelCity, setHotelCity] = useState('All');
  const [nights, setNights] = useState(3);
  const [guests, setGuests] = useState(2);
  const [maxHotelPrice, setMaxHotelPrice] = useState('');

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const { addToast } = useToast();
  const { fetchCounts } = useAuth();
  const navigate = useNavigate();

  const loadTravelData = useCallback(async () => {
    setError('');
    try {
      const [flRes, htRes, bkRes] = await Promise.all([
        api.get('/flights', {
          params: {
            from: fromCity !== 'All' ? fromCity : undefined,
            to: toCity !== 'All' ? toCity : undefined,
          },
        }),
        api.get('/hotels', {
          params: {
            city: hotelCity !== 'All' ? hotelCity : undefined,
            maxPrice: maxHotelPrice || undefined,
          },
        }),
        api.get('/bookings'),
      ]);
      setFlights(flRes.data.data.flights || []);
      setHotels(htRes.data.data.hotels || []);
      setBookings(bkRes.data.data.bookings || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load simulated travel inventory');
    } finally {
      setLoading(false);
    }
  }, [fromCity, toCity, hotelCity, maxHotelPrice]);

  useEffect(() => {
    loadTravelData();
  }, [loadTravelData]);

  const handlePrepareFlightBooking = async (flight) => {
    setBusy(true);
    try {
      await api.post('/bookings', {
        type: 'FLIGHT',
        flightId: flight._id,
        passengers: Number(passengers),
        travelDate: departureDate,
      });
      await fetchCounts();
      addToast({
        title: 'Simulated Flight Prepared',
        message: 'Confirm booking & payment in Approval Center.',
        type: 'warning',
      });
      navigate('/approvals');
    } catch (err) {
      addToast({ title: 'Booking Error', message: err.response?.data?.message || 'Error', type: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const handlePrepareHotelBooking = async (hotel) => {
    setBusy(true);
    try {
      await api.post('/bookings', {
        type: 'HOTEL',
        hotelId: hotel._id,
        nights: Number(nights),
        guests: Number(guests),
      });
      await fetchCounts();
      addToast({
        title: 'Simulated Hotel Prepared',
        message: 'Confirm reservation & payment in Approval Center.',
        type: 'warning',
      });
      navigate('/approvals');
    } catch (err) {
      addToast({ title: 'Reservation Error', message: err.response?.data?.message || 'Error', type: 'error' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900 flex items-center gap-2.5">
        <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
        <span>
          <strong>Simulated Travel Inventory:</strong> Flights and hotels shown here use seeded demo data and simulated booking workflows—not live airline or hotel GDS reservations.
        </span>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => setTab('flights')}
          className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium border ${
            tab === 'flights'
              ? 'border-[#5B67F1] bg-[#5B67F1]/10 text-[#5B67F1]'
              : 'border-[#E8EDF4] bg-white text-[#64748B]'
          }`}
        >
          <Plane className="h-3.5 w-3.5" />
          Flights ({flights.length})
        </button>
        <button
          onClick={() => setTab('hotels')}
          className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium border ${
            tab === 'hotels'
              ? 'border-[#5B67F1] bg-[#5B67F1]/10 text-[#5B67F1]'
              : 'border-[#E8EDF4] bg-white text-[#64748B]'
          }`}
        >
          <Building2 className="h-3.5 w-3.5" />
          Hotels ({hotels.length})
        </button>
        <button
          onClick={() => setTab('bookings')}
          className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium border ${
            tab === 'bookings'
              ? 'border-[#5B67F1] bg-[#5B67F1]/10 text-[#5B67F1]'
              : 'border-[#E8EDF4] bg-white text-[#64748B]'
          }`}
        >
          <Ticket className="h-3.5 w-3.5" />
          Simulated Bookings ({bookings.length})
        </button>
      </div>

      {loading ? (
        <LoadingState rows={4} label="Loading travel inventory..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadTravelData} />
      ) : tab === 'flights' ? (
        <div className="space-y-4">
          <div className="os-card p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
            <div>
              <label className="micro-label block mb-1">From</label>
              <select value={fromCity} onChange={(e) => setFromCity(e.target.value)} className="os-input text-xs">
                {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="micro-label block mb-1">To</label>
              <select value={toCity} onChange={(e) => setToCity(e.target.value)} className="os-input text-xs">
                {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="micro-label block mb-1">Departure Date</label>
              <input type="date" value={departureDate} onChange={(e) => setDepartureDate(e.target.value)} className="os-input text-xs" />
            </div>
            <div>
              <label className="micro-label block mb-1">Passengers</label>
              <input type="number" min={1} max={9} value={passengers} onChange={(e) => setPassengers(Number(e.target.value))} className="os-input text-xs" />
            </div>
            <button onClick={loadTravelData} className="os-btn-primary text-xs h-10">
              <Search className="h-3.5 w-3.5" />
              Search Flights
            </button>
          </div>

          {flights.length === 0 ? (
            <EmptyState icon={Plane} title="No simulated flights on this route" description="Try setting From/To to All or Delhi → Goa." />
          ) : (
            <div className="space-y-3">
              {flights.map((f) => (
                <FlightCard
                  key={f._id}
                  flight={f}
                  passengers={passengers}
                  actionLabel={busy ? 'Preparing...' : 'Prepare Booking'}
                  onSelect={handlePrepareFlightBooking}
                />
              ))}
            </div>
          )}
        </div>
      ) : tab === 'hotels' ? (
        <div className="space-y-4">
          <div className="os-card p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
            <div>
              <label className="micro-label block mb-1">Destination City</label>
              <select value={hotelCity} onChange={(e) => setHotelCity(e.target.value)} className="os-input text-xs">
                {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="micro-label block mb-1">Nights</label>
              <input type="number" min={1} max={30} value={nights} onChange={(e) => setNights(Number(e.target.value))} className="os-input text-xs" />
            </div>
            <div>
              <label className="micro-label block mb-1">Guests</label>
              <input type="number" min={1} max={10} value={guests} onChange={(e) => setGuests(Number(e.target.value))} className="os-input text-xs" />
            </div>
            <div>
              <label className="micro-label block mb-1">Max Price / Night</label>
              <input type="number" placeholder="e.g. 5000" value={maxHotelPrice} onChange={(e) => setMaxHotelPrice(e.target.value)} className="os-input text-xs" />
            </div>
            <button onClick={loadTravelData} className="os-btn-primary text-xs h-10">
              <Search className="h-3.5 w-3.5" />
              Search Hotels
            </button>
          </div>

          {hotels.length === 0 ? (
            <EmptyState icon={Building2} title="No simulated hotels matched" description="Try broadening your city or nightly price filter." />
          ) : (
            <div className="space-y-3">
              {hotels.map((h) => (
                <HotelCard
                  key={h._id}
                  hotel={h}
                  nights={nights}
                  actionLabel={busy ? 'Preparing...' : 'Prepare Reservation'}
                  onSelect={handlePrepareHotelBooking}
                />
              ))}
            </div>
          )}
        </div>
      ) : bookings.length === 0 ? (
        <EmptyState
          icon={Ticket}
          title="No simulated bookings yet"
          description="Prepare a flight or hotel reservation and authorize it in the Approval Center."
        />
      ) : (
        <div className="space-y-3">
          {bookings.map((b) => (
            <div key={b._id} className="os-card p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-[#172033]">{b.bookingRef}</span>
                  <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                    {b.status} (Simulated)
                  </span>
                </div>
                <p className="text-xs font-medium text-[#172033] mt-1">
                  {b.type === 'FLIGHT'
                    ? `${b.details?.airline} ${b.details?.flightNumber} (${b.details?.fromCity} → ${b.details?.toCity})`
                    : `${b.details?.hotelName} (${b.details?.nights} nights, ${b.details?.roomType})`}
                </p>
                <p className="text-[11px] text-[#94A3B8] mt-1">
                  Payment Ref: {b.paymentTransactionId} • {formatDateTime(b.createdAt)}
                </p>
              </div>
              <p className="text-lg font-semibold text-[#172033]">{formatINR(b.totalAmount)}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
