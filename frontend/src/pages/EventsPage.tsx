import { useCallback, useEffect, useState } from 'react';
import {
  Calendar,
  Edit3,
  MapPin,
  Plus,
  PlusCircle,
  Search,
  Ticket,
  Trash2,
  Users,
} from 'lucide-react';
import { api } from '../api/client';
import { AddSeatsModal } from '../components/AddSeatsModal';
import { AdminEventModal } from '../components/AdminEventModal';
import { BookModal } from '../components/BookModal';
import { useAuth } from '../context/AuthContext';
import { EventItem } from '../types';

const CATEGORY_COLORS: Record<string, string> = {
  concert: 'bg-pink-500/15 text-pink-300 border-pink-500/30',
  conference: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  sports: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  theatre: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
};

export function EventsPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Search filters
  const [nameFilter, setNameFilter] = useState('');
  const [venueFilter, setVenueFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Modals
  const [bookingEvent, setBookingEvent] = useState<EventItem | null>(null);
  const [editingEvent, setEditingEvent] = useState<EventItem | null | 'new'>(null);
  const [addSeatsEvent, setAddSeatsEvent] = useState<EventItem | null>(null);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    try {
      const hasFilters =
        nameFilter || venueFilter || categoryFilter || minPrice || maxPrice || startDate || endDate;
      const data = hasFilters
        ? await api.searchEvents({
            name: nameFilter,
            venue: venueFilter,
            category: categoryFilter,
            minPrice,
            maxPrice,
            startDate: startDate ? new Date(startDate).toISOString() : '',
            endDate: endDate ? new Date(`${endDate}T23:59:59`).toISOString() : '',
          })
        : await api.getEvents();
      setEvents(data);
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to load events',
      });
    } finally {
      setLoading(false);
    }
  }, [nameFilter, venueFilter, categoryFilter, minPrice, maxPrice, startDate, endDate]);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  const handleBook = async (tickets: number) => {
    if (!bookingEvent) return;
    await api.bookTickets(bookingEvent.id, tickets);
    setBanner({
      type: 'success',
      text: `Successfully booked ${tickets} ticket${tickets > 1 ? 's' : ''} for ${bookingEvent.name}!`,
    });
    await loadEvents();
  };

  const handleSaveEvent = async (payload: Omit<EventItem, 'id' | 'createdAt'>) => {
    if (editingEvent && editingEvent !== 'new') {
      await api.updateEvent(editingEvent.id, payload);
      setBanner({ type: 'success', text: `Updated "${payload.name}"` });
    } else {
      await api.createEvent(payload);
      setBanner({ type: 'success', text: `Created "${payload.name}"` });
    }
    await loadEvents();
  };

  const handleDelete = async (evt: EventItem) => {
    if (!window.confirm(`Delete "${evt.name}" (${evt.eventCode})?`)) return;
    try {
      await api.deleteEvent(evt.id);
      setBanner({ type: 'success', text: `Deleted "${evt.name}"` });
      await loadEvents();
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Delete failed',
      });
    }
  };

  const handleAddSeats = async (seats: number) => {
    if (!addSeatsEvent) return;
    await api.addSeats(addSeatsEvent.id, seats);
    setBanner({
      type: 'success',
      text: `Added ${seats} seats to "${addSeatsEvent.name}"`,
    });
    await loadEvents();
  };

  const clearFilters = () => {
    setNameFilter('');
    setVenueFilter('');
    setCategoryFilter('');
    setMinPrice('');
    setMaxPrice('');
    setStartDate('');
    setEndDate('');
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white">Upcoming Events</h1>
          <p className="mt-1 text-sm text-slate-400">
            Browse live concerts, conferences, sports, and theatre experiences.
          </p>
        </div>

        {isAdmin && (
          <button
            onClick={() => setEditingEvent('new')}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/20 hover:bg-indigo-500"
          >
            <Plus className="h-4 w-4" />
            <span>Add Event</span>
          </button>
        )}
      </div>

      {banner && (
        <div
          className={`mt-5 flex items-center justify-between rounded-xl border px-4 py-3 text-sm ${
            banner.type === 'success'
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
              : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
          }`}
        >
          <span>{banner.text}</span>
          <button onClick={() => setBanner(null)} className="text-xs underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Search & Filter Bar */}
      <section className="mt-6 rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
            <input
              type="text"
              placeholder="Search by event name..."
              value={nameFilter}
              onChange={(e) => setNameFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2 pl-9 pr-3 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <input
            type="text"
            placeholder="Filter by venue..."
            value={venueFilter}
            onChange={(e) => setVenueFilter(e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
          />

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
          >
            <option value="">All Categories</option>
            <option value="concert">Concert</option>
            <option value="conference">Conference</option>
            <option value="sports">Sports</option>
            <option value="theatre">Theatre</option>
          </select>

          <div className="flex gap-2">
            <input
              type="number"
              min={0}
              placeholder="Min $"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              className="w-1/2 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
            <input
              type="number"
              min={0}
              placeholder="Max $"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              className="w-1/2 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span>Date Range:</span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white focus:border-indigo-500 focus:outline-none"
            />
            <span>to</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={clearFilters}
            className="text-xs font-medium text-indigo-400 hover:text-indigo-300"
          >
            Reset Filters
          </button>
        </div>
      </section>

      {/* Events Grid */}
      {loading ? (
        <div className="mt-12 text-center text-sm text-slate-400">Loading upcoming events...</div>
      ) : events.length === 0 ? (
        <div className="mt-12 rounded-2xl border border-dashed border-slate-800 p-12 text-center">
          <p className="text-base font-medium text-slate-300">No upcoming events match your search.</p>
          <p className="mt-1 text-sm text-slate-500">Try clearing filters or check back soon.</p>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {events.map((evt) => {
            const hasStarted = new Date(evt.dateTime).getTime() <= Date.now();
            const isSoldOut = evt.seatsAvailable === 0;
            const disabled = hasStarted || isSoldOut;
            const badgeClass =
              CATEGORY_COLORS[evt.category.toLowerCase()] ??
              'bg-indigo-500/15 text-indigo-300 border-indigo-500/30';

            return (
              <article
                key={evt.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/80 p-5 shadow-lg transition hover:border-slate-700"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${badgeClass}`}
                    >
                      {evt.category}
                    </span>
                    <span className="font-mono text-xs text-slate-500">{evt.eventCode}</span>
                  </div>

                  <h2 className="mt-3 text-lg font-bold text-white">{evt.name}</h2>

                  <div className="mt-3 space-y-1.5 text-sm text-slate-400">
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-slate-500" />
                      <span>{evt.venue}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-slate-500" />
                      <span>{new Date(evt.dateTime).toLocaleString()}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-slate-500" />
                      <span
                        className={
                          isSoldOut
                            ? 'font-semibold text-rose-400'
                            : evt.seatsAvailable <= 10
                              ? 'font-semibold text-amber-300'
                              : 'text-slate-300'
                        }
                      >
                        {isSoldOut ? 'Sold Out' : `${evt.seatsAvailable} seats available`}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-5 border-t border-slate-800 pt-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-xs text-slate-500">Ticket Price</span>
                      <p className="text-xl font-extrabold text-white">
                        ${evt.ticketPrice.toFixed(2)}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => setBookingEvent(evt)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500"
                    >
                      <Ticket className="h-4 w-4" />
                      <span>{isSoldOut ? 'Sold Out' : hasStarted ? 'Started' : 'Book'}</span>
                    </button>
                  </div>

                  {isAdmin && (
                    <div className="mt-3 flex items-center justify-end gap-2 border-t border-slate-800/70 pt-3">
                      <button
                        type="button"
                        onClick={() => setAddSeatsEvent(evt)}
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-300 hover:bg-emerald-500/20"
                      >
                        <PlusCircle className="h-3.5 w-3.5" />
                        <span>Seats</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingEvent(evt)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-slate-700"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(evt)}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-xs font-medium text-rose-300 hover:bg-rose-500/20"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {bookingEvent && (
        <BookModal
          event={bookingEvent}
          onClose={() => setBookingEvent(null)}
          onConfirm={handleBook}
        />
      )}

      {editingEvent && (
        <AdminEventModal
          event={editingEvent === 'new' ? null : editingEvent}
          onClose={() => setEditingEvent(null)}
          onSave={handleSaveEvent}
        />
      )}

      {addSeatsEvent && (
        <AddSeatsModal
          event={addSeatsEvent}
          onClose={() => setAddSeatsEvent(null)}
          onConfirm={handleAddSeats}
        />
      )}
    </main>
  );
}
