import { useState } from 'react';
import { Ticket, X } from 'lucide-react';
import { EventItem } from '../types';

interface BookModalProps {
  event: EventItem;
  onClose: () => void;
  onConfirm: (tickets: number) => Promise<void>;
}

export function BookModal({ event, onClose, onConfirm }: BookModalProps) {
  const [tickets, setTickets] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const totalPrice = (event.ticketPrice * tickets).toFixed(2);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await onConfirm(tickets);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Booking failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
        <div className="flex items-start justify-between">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-indigo-400">
              {event.eventCode}
            </span>
            <h2 className="mt-1 text-xl font-bold text-white">{event.name}</h2>
            <p className="mt-0.5 text-sm text-slate-400">{event.venue}</p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Close booking modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <label className="block text-sm font-medium text-slate-300">
              Number of Tickets (Available: {event.seatsAvailable})
            </label>
            <div className="mt-2 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setTickets((t) => Math.max(1, t - 1))}
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-lg font-semibold text-white hover:bg-slate-700"
              >
                -
              </button>
              <input
                type="number"
                min={1}
                max={event.seatsAvailable}
                step={1}
                value={tickets}
                onChange={(e) => setTickets(Math.max(1, parseInt(e.target.value, 10) || 1))}
                className="h-10 w-24 rounded-lg border border-slate-700 bg-slate-950 text-center text-base font-semibold text-white focus:border-indigo-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setTickets((t) => Math.min(event.seatsAvailable, t + 1))}
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-lg font-semibold text-white hover:bg-slate-700"
              >
                +
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <div className="flex justify-between text-sm text-slate-400">
              <span>Price per ticket</span>
              <span>${event.ticketPrice.toFixed(2)}</span>
            </div>
            <div className="mt-2 flex justify-between border-t border-slate-800 pt-2 text-base font-bold text-white">
              <span>Total</span>
              <span className="text-indigo-400">${totalPrice}</span>
            </div>
          </div>

          {error && (
            <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-300">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-300 hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/20 hover:bg-indigo-500 disabled:opacity-50"
            >
              <Ticket className="h-4 w-4" />
              <span>{submitting ? 'Booking...' : 'Confirm Booking'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
