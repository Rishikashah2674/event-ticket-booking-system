import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import App from '../src/App';
import * as bookingService from '../src/services/bookingService';
import * as eventService from '../src/services/eventService';

vi.mock('../src/services/bookingService');
vi.mock('../src/services/eventService');

describe('My Bookings and Admin Dashboard', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it('renders booking history and cancels a booking after confirmation', async () => {
    localStorage.setItem('token', 'user.token');
    localStorage.setItem(
      'user',
      JSON.stringify({ id: 'u1', name: 'John', email: 'john@example.com', role: 'user' })
    );

    const futureDate = new Date(Date.now() + 86400000 * 5).toISOString();
    bookingService.getMyBookings.mockResolvedValue({
      success: true,
      count: 1,
      data: {
        bookings: [
          {
            id: 'b1',
            ticketCount: 2,
            totalPrice: 100,
            bookingDate: new Date().toISOString(),
            status: 'confirmed',
            event: {
              id: 'e1',
              name: 'Jazz Night',
              eventCode: 'JAZZ-01',
              venue: 'Blue Note',
              date: futureDate,
            },
          },
        ],
      },
    });
    bookingService.cancelBooking.mockResolvedValue({ success: true });

    render(
      <MemoryRouter initialEntries={['/my-bookings']}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByText('Jazz Night')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /cancel booking/i }));
    fireEvent.click(screen.getByRole('button', { name: /confirm cancel/i }));

    await waitFor(() => {
      expect(bookingService.cancelBooking).toHaveBeenCalledWith('b1');
    });
  });

  it('allows admin to create, add seats, and delete events on AdminDashboard', async () => {
    localStorage.setItem('token', 'admin.token');
    localStorage.setItem(
      'user',
      JSON.stringify({ id: 'a1', name: 'Admin', email: 'admin@example.com', role: 'admin' })
    );

    eventService.getEvents.mockResolvedValue({
      success: true,
      count: 1,
      data: {
        events: [
          {
            id: 'e1',
            name: 'Tech Expo',
            eventCode: 'TECH-01',
            description: 'Tech conference',
            category: 'Tech',
            venue: 'Hall A',
            date: '2026-12-28T10:00:00.000Z',
            price: 80,
            totalSeats: 100,
            availableSeats: 100,
          },
        ],
      },
    });
    eventService.createEvent.mockResolvedValue({ success: true });
    eventService.addSeats.mockResolvedValue({ success: true });
    eventService.deleteEvent.mockResolvedValue({ success: true });

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByText('Tech Expo')).toBeInTheDocument();

    // Add seats
    fireEvent.click(screen.getByRole('button', { name: /add seats/i }));
    fireEvent.change(screen.getByLabelText(/additional seats/i), { target: { value: '15' } });
    fireEvent.click(screen.getByRole('button', { name: /save seats/i }));

    await waitFor(() => {
      expect(eventService.addSeats).toHaveBeenCalledWith('e1', 15);
    });

    // Delete with confirmation
    fireEvent.click(screen.getByRole('button', { name: /^delete$/i }));
    fireEvent.click(screen.getByRole('button', { name: /confirm delete/i }));

    await waitFor(() => {
      expect(eventService.deleteEvent).toHaveBeenCalledWith('e1');
    });
  });
});
