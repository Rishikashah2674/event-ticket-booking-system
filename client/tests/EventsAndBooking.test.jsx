import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import App from '../src/App';
import * as eventService from '../src/services/eventService';
import * as bookingService from '../src/services/bookingService';

vi.mock('../src/services/eventService');
vi.mock('../src/services/bookingService');

const mockEvents = [
  {
    id: 'e1',
    name: 'Indie Rock Live',
    eventCode: 'ROCK-01',
    description: 'Live indie rock concert.',
    category: 'Music',
    venue: 'Arena Hall',
    date: '2026-12-28T19:00:00.000Z',
    price: 50,
    totalSeats: 100,
    availableSeats: 20,
  },
];

describe('Events Browsing, Search/Filters, and Booking', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    eventService.getEvents.mockResolvedValue({
      success: true,
      count: mockEvents.length,
      data: { events: mockEvents },
    });
  });

  it('lists upcoming events and supports search/filter queries', async () => {
    render(
      <MemoryRouter initialEntries={['/events']}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByText('Indie Rock Live')).toBeInTheDocument();
    expect(screen.getByText('20 seats left')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/search events/i), { target: { value: 'Indie' } });
    fireEvent.change(screen.getByLabelText(/minimum price/i), { target: { value: '20' } });
    fireEvent.click(screen.getByRole('button', { name: /^search$/i }));

    await waitFor(() => {
      expect(eventService.getEvents).toHaveBeenLastCalledWith(
        expect.objectContaining({ search: 'Indie', minPrice: '20' })
      );
    });
  });

  it('dynamically calculates total price and submits a booking', async () => {
    localStorage.setItem('token', 'user.token');
    localStorage.setItem(
      'user',
      JSON.stringify({ id: 'u1', name: 'John', email: 'john@example.com', role: 'user' })
    );

    bookingService.createBooking.mockResolvedValue({
      success: true,
      data: { booking: { id: 'b1', ticketCount: 3, totalPrice: 150, status: 'confirmed' } },
    });

    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>
    );

    // Home lists the event (trending + upcoming); "Book Tickets" opens the event details page
    const bookLinks = await screen.findAllByRole('link', { name: /book tickets/i });
    fireEvent.click(bookLinks[0]);
    expect(await screen.findByRole('heading', { name: 'Indie Rock Live' })).toBeInTheDocument();

    const qtyInput = await screen.findByLabelText(/ticket quantity/i);
    fireEvent.change(qtyInput, { target: { value: '3' } });

    expect(screen.getByTestId('booking-total')).toHaveTextContent('₹150');

    fireEvent.click(screen.getByRole('button', { name: /confirm booking/i }));

    await waitFor(() => {
      expect(bookingService.createBooking).toHaveBeenCalledWith({
        eventId: 'e1',
        ticketCount: 3,
      });
    });

    expect(await screen.findByRole('alert')).toHaveTextContent(/booking confirmed/i);
    expect(screen.getByText('17 seats left')).toBeInTheDocument();
  });
});
