import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import App from '../src/App';
import SmartImage from '../src/components/SmartImage';
import { FALLBACK_IMAGE, getEventImage, splitVenue } from '../src/utils/eventMedia';
import * as eventService from '../src/services/eventService';
import * as bookingService from '../src/services/bookingService';

vi.mock('../src/services/eventService');
vi.mock('../src/services/bookingService');
vi.mock('../src/services/authService');

const future = (days) => new Date(Date.now() + days * 86400000).toISOString();

const mockEvents = [
  {
    id: 'e1',
    name: 'Echoes Music Festival',
    eventCode: 'EP-MUSIC-ECHOES',
    description: 'Live music.',
    category: 'Music',
    venue: 'GMDC Ground, Ahmedabad',
    date: future(10),
    price: 1499,
    totalSeats: 800,
    availableSeats: 800,
  },
  {
    id: 'e2',
    name: 'FutureTech Innovation Summit',
    eventCode: 'EP-TECH-FUTURE',
    description: 'Tech summit.',
    category: 'Technology',
    venue: 'Convention Centre, Ahmedabad',
    date: future(20),
    price: 2499,
    totalSeats: 500,
    availableSeats: 0,
  },
];

const renderAt = (path) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>
  );

describe('EventPass redesign', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    eventService.getEvents.mockResolvedValue({
      success: true,
      count: mockEvents.length,
      data: { events: mockEvents },
    });
  });

  it('home page shows categories, trending and upcoming sections from real API data', async () => {
    renderAt('/');
    expect(await screen.findByRole('heading', { name: /trending events/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /upcoming events/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /explore by category/i })).toBeInTheDocument();
    // Sold-out events are excluded from "Trending" but still listed in "Upcoming"
    await waitFor(() => expect(screen.getAllByText('FutureTech Innovation Summit')).toHaveLength(1));
    expect(screen.getByText('Sold Out')).toBeInTheDocument();
  });

  it('explore page reads the category from the URL and can clear filters', async () => {
    renderAt('/events?category=Music');
    await waitFor(() => {
      expect(eventService.getEvents).toHaveBeenCalledWith(
        expect.objectContaining({ category: 'Music' })
      );
    });

    fireEvent.click(await screen.findByRole('button', { name: /^clear filters$/i }));
    await waitFor(() => {
      expect(eventService.getEvents).toHaveBeenLastCalledWith(
        expect.objectContaining({ category: '', search: '' })
      );
    });
  });

  it('rejects a minimum price greater than the maximum price', async () => {
    renderAt('/events');
    await screen.findAllByText('Echoes Music Festival');
    const callsBefore = eventService.getEvents.mock.calls.length;

    fireEvent.change(screen.getByLabelText(/minimum price/i), { target: { value: '500' } });
    fireEvent.change(screen.getByLabelText(/maximum price/i), { target: { value: '100' } });
    fireEvent.click(screen.getByRole('button', { name: /^search$/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/minimum price cannot be greater/i);
    expect(eventService.getEvents.mock.calls.length).toBe(callsBefore);
  });

  it('event details page asks guests to log in before booking', async () => {
    renderAt('/events/e1');
    expect(await screen.findByRole('heading', { name: 'Echoes Music Festival' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /login to book/i })).toHaveAttribute('href', '/login');
    expect(screen.queryByLabelText(/ticket quantity/i)).not.toBeInTheDocument();
  });

  it('ticket stepper updates the total and booking errors are shown', async () => {
    localStorage.setItem('token', 'user.token');
    localStorage.setItem('user', JSON.stringify({ id: 'u1', name: 'John', role: 'user' }));
    bookingService.createBooking.mockRejectedValue({
      response: { data: { message: 'Insufficient available seats for this event' } },
    });

    renderAt('/events/e1');
    fireEvent.click(await screen.findByRole('button', { name: /increase tickets/i }));
    fireEvent.click(screen.getByRole('button', { name: /increase tickets/i }));
    expect(screen.getByLabelText(/ticket quantity/i)).toHaveValue(3);
    expect(screen.getByTestId('booking-total')).toHaveTextContent('₹4,497');

    fireEvent.click(screen.getByRole('button', { name: /confirm booking/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/insufficient available seats/i);
    expect(bookingService.createBooking).toHaveBeenCalledWith({ eventId: 'e1', ticketCount: 3 });
  });

  it('shows a not-available state for unknown events', async () => {
    renderAt('/events/does-not-exist');
    expect(await screen.findByRole('heading', { name: /event not available/i })).toBeInTheDocument();
  });

  it('password field visibility can be toggled', async () => {
    renderAt('/login');
    const input = screen.getByLabelText(/^password$/i);
    expect(input).toHaveAttribute('type', 'password');
    fireEvent.click(screen.getByRole('button', { name: /show characters/i }));
    expect(input).toHaveAttribute('type', 'text');
  });

  it('admin can search managed events and sees stats from real data', async () => {
    localStorage.setItem('token', 'admin.token');
    localStorage.setItem('user', JSON.stringify({ id: 'a1', name: 'Admin', role: 'admin' }));

    renderAt('/admin');
    expect(await screen.findByText('Echoes Music Festival')).toBeInTheDocument();
    // Total capacity = 800 + 500
    expect(screen.getByText('1,300')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/search managed events/i), {
      target: { value: 'futuretech' },
    });
    expect(screen.queryByText('Echoes Music Festival')).not.toBeInTheDocument();
    expect(screen.getByText('FutureTech Innovation Summit')).toBeInTheDocument();
  });

  it('admin create form opens in a dialog and validates required fields', async () => {
    localStorage.setItem('token', 'admin.token');
    localStorage.setItem('user', JSON.stringify({ id: 'a1', name: 'Admin', role: 'admin' }));

    renderAt('/admin');
    await screen.findByText('Echoes Music Festival');
    fireEvent.click(screen.getByRole('button', { name: /new event/i }));
    const dialog = screen.getByRole('dialog');

    fireEvent.click(within(dialog).getByRole('button', { name: /^create event$/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/all event fields are required/i);
    expect(eventService.createEvent).not.toHaveBeenCalled();
  });
});

describe('Event media helpers', () => {
  it('falls back to a local image when a remote image fails', () => {
    render(<SmartImage src="https://example.invalid/broken.jpg" alt="poster" />);
    const img = screen.getByAltText('poster');
    fireEvent.error(img);
    expect(img).toHaveAttribute('src', FALLBACK_IMAGE);
  });

  it('gives the seeded events distinct images and splits venue/city', () => {
    const a = getEventImage({ eventCode: 'EP-MUSIC-ECHOES', category: 'Music' });
    const b = getEventImage({ eventCode: 'EP-FOOD-CARNIVAL', category: 'Food & Lifestyle' });
    expect(a).not.toEqual(b);
    expect(splitVenue('Narendra Modi Stadium, Ahmedabad')).toEqual({
      place: 'Narendra Modi Stadium',
      city: 'Ahmedabad',
    });
  });
});
