import { AuthResponse, BookingItem, EventItem } from '../types';

const API_BASE = '/api';

function getToken(): string | null {
  return localStorage.getItem('stagepass_token');
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed with status ${res.status}`);
  }

  return data as T;
}

export const api = {
  register: (payload: { name: string; email: string; password: string }) =>
    request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: { email: string; password: string }) =>
    request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getEvents: () => request<EventItem[]>('/events'),

  searchEvents: (params: Record<string, string>) => {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (value.trim() !== '') {
        query.set(key, value.trim());
      }
    }
    const qs = query.toString();
    return request<EventItem[]>(qs ? `/events/search?${qs}` : '/events');
  },

  createEvent: (payload: Omit<EventItem, 'id' | 'createdAt'>) =>
    request<EventItem>('/events', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateEvent: (id: number, payload: Partial<Omit<EventItem, 'id' | 'createdAt'>>) =>
    request<EventItem>(`/events/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deleteEvent: (id: number) =>
    request<{ message: string }>(`/events/${id}`, {
      method: 'DELETE',
    }),

  addSeats: (id: number, seats: number) =>
    request<EventItem>(`/events/${id}/add-seats`, {
      method: 'POST',
      body: JSON.stringify({ seats }),
    }),

  bookTickets: (eventId: number, tickets: number) =>
    request<BookingItem>(`/events/${eventId}/book`, {
      method: 'POST',
      body: JSON.stringify({ tickets }),
    }),

  getMyBookings: () => request<BookingItem[]>('/bookings/me'),

  cancelBooking: (bookingId: number) =>
    request<BookingItem>(`/bookings/${bookingId}/cancel`, {
      method: 'POST',
    }),
};
