import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import App from '../src/App';
import * as eventService from '../src/services/eventService';
import * as paymentService from '../src/services/paymentService';
import * as bookingService from '../src/services/bookingService';

vi.mock('../src/services/eventService');
vi.mock('../src/services/paymentService');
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

describe('Events Browsing, Search/Filters, and Razorpay Booking', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    eventService.getEvents.mockResolvedValue({
      success: true,
      count: mockEvents.length,
      data: { events: mockEvents },
    });
  });

  afterEach(() => {
    delete window.Razorpay;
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

  it('opens Razorpay Checkout, verifies payment, and confirms booking', async () => {
    localStorage.setItem('token', 'user.token');
    localStorage.setItem(
      'user',
      JSON.stringify({ id: 'u1', name: 'John', email: 'john@example.com', role: 'user' })
    );

    paymentService.createRazorpayOrder.mockResolvedValue({
      success: true,
      data: {
        orderId: 'order_test_1',
        amount: 15000,
        currency: 'INR',
        keyId: 'rzp_test_123',
        bookingId: 'b1',
      },
    });
    paymentService.verifyRazorpayPayment.mockResolvedValue({
      success: true,
      data: { booking: { id: 'b1', status: 'confirmed', paymentStatus: 'paid' } },
    });

    let capturedOptions;
    window.Razorpay = vi.fn().mockImplementation((opts) => {
      capturedOptions = opts;
      return {
        open: vi.fn(),
        on: vi.fn(),
      };
    });

    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>
    );

    const bookLinks = await screen.findAllByRole('link', { name: /book tickets/i });
    fireEvent.click(bookLinks[0]);
    expect(await screen.findByRole('heading', { name: 'Indie Rock Live' })).toBeInTheDocument();

    const qtyInput = await screen.findByLabelText(/ticket quantity/i);
    fireEvent.change(qtyInput, { target: { value: '3' } });
    expect(screen.getByTestId('booking-total')).toHaveTextContent('₹150');

    fireEvent.click(screen.getByRole('button', { name: /proceed to pay/i }));

    await waitFor(() => {
      expect(paymentService.createRazorpayOrder).toHaveBeenCalledWith({
        eventId: 'e1',
        ticketCount: 3,
      });
      expect(window.Razorpay).toHaveBeenCalledWith(
        expect.objectContaining({
          key: 'rzp_test_123',
          order_id: 'order_test_1',
          amount: 15000,
        })
      );
    });

    await capturedOptions.handler({
      razorpay_order_id: 'order_test_1',
      razorpay_payment_id: 'pay_test_1',
      razorpay_signature: 'sig_test_1',
    });

    await waitFor(() => {
      expect(paymentService.verifyRazorpayPayment).toHaveBeenCalledWith({
        razorpay_order_id: 'order_test_1',
        razorpay_payment_id: 'pay_test_1',
        razorpay_signature: 'sig_test_1',
      });
    });

    expect(await screen.findByRole('alert')).toHaveTextContent(/booking confirmed/i);
    expect(screen.getByText('17 seats left')).toBeInTheDocument();

    bookingService.downloadBookingTicket.mockResolvedValue(new Blob(['%PDF-1.4']));
    const downloadBtn = screen.getByRole('button', { name: /download ticket pdf/i });
    fireEvent.click(downloadBtn);
    await waitFor(() => {
      expect(bookingService.downloadBookingTicket).toHaveBeenCalledWith('b1');
    });
  });

  it('handles Razorpay checkout dismissal and payment failure cleanly', async () => {
    localStorage.setItem('token', 'user.token');
    localStorage.setItem(
      'user',
      JSON.stringify({ id: 'u1', name: 'John', email: 'john@example.com', role: 'user' })
    );

    paymentService.createRazorpayOrder.mockResolvedValue({
      success: true,
      data: { orderId: 'order_dismiss_1', amount: 5000, currency: 'INR', keyId: 'rzp_test_123' },
    });
    paymentService.cancelRazorpayOrder.mockResolvedValue({ success: true });

    let capturedOptions;
    let failHandler;
    window.Razorpay = vi.fn().mockImplementation((opts) => {
      capturedOptions = opts;
      return {
        open: vi.fn(),
        on: vi.fn((ev, cb) => {
          if (ev === 'payment.failed') failHandler = cb;
        }),
      };
    });

    render(
      <MemoryRouter initialEntries={['/events/e1']}>
        <App />
      </MemoryRouter>
    );

    const payBtn = await screen.findByRole('button', { name: /proceed to pay/i });
    fireEvent.click(payBtn);

    await waitFor(() => {
      expect(capturedOptions).toBeDefined();
    });

    // Dismiss checkout
    await capturedOptions.modal.ondismiss();
    await waitFor(() => {
      expect(paymentService.cancelRazorpayOrder).toHaveBeenCalledWith('order_dismiss_1');
    });
    expect(await screen.findByRole('alert')).toHaveTextContent(/payment was cancelled/i);

    // Failed payment callback
    fireEvent.click(screen.getByRole('button', { name: /proceed to pay/i }));
    await waitFor(() => expect(failHandler).toBeTypeOf('function'));
    await failHandler({ error: { description: 'Card declined' } });
    expect(await screen.findByRole('alert')).toHaveTextContent(/card declined/i);
  });
});
