import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import App from '../src/App';
import * as authService from '../src/services/authService';
import * as eventService from '../src/services/eventService';

vi.mock('../src/services/authService');
vi.mock('../src/services/eventService', () => ({
  getEvents: vi.fn().mockResolvedValue({ success: true, count: 0, data: { events: [] } }),
  createEvent: vi.fn(),
  updateEvent: vi.fn(),
  deleteEvent: vi.fn(),
  addSeats: vi.fn(),
}));

describe('Authentication, State, and Protected Routes', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it('validates and submits the registration form', async () => {
    authService.registerUser.mockResolvedValue({
      success: true,
      data: { user: { id: 'u1', name: 'Jane', email: 'jane@example.com', role: 'user' } },
    });

    render(
      <MemoryRouter initialEntries={['/register']}>
        <App />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /create account/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/name is required/i);

    fireEvent.change(screen.getByLabelText(/full name/i), { target: { value: 'Jane Doe' } });
    fireEvent.change(screen.getByLabelText(/email address/i), { target: { value: 'jane@example.com' } });
    fireEvent.change(screen.getByLabelText(/password/i), { target: { value: 'SecurePass123' } });
    fireEvent.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => {
      expect(authService.registerUser).toHaveBeenCalledWith({
        name: 'Jane Doe',
        email: 'jane@example.com',
        password: 'SecurePass123',
      });
    });
    expect(await screen.findByRole('alert')).toHaveTextContent(/account created successfully/i);
  });

  it('logs in a user, persists auth in localStorage, and supports logout', async () => {
    authService.loginUser.mockResolvedValue({
      success: true,
      data: {
        user: { id: 'u1', name: 'John Doe', email: 'john@example.com', role: 'user' },
        token: 'fake.jwt.token',
      },
    });

    render(
      <MemoryRouter initialEntries={['/login']}>
        <App />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText(/email address/i), { target: { value: 'john@example.com' } });
    fireEvent.change(screen.getByLabelText(/password/i), { target: { value: 'Password123' } });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(localStorage.getItem('token')).toBe('fake.jwt.token');
    });

    // Profile menu shows the logged-in user's name and role
    const accountButton = await screen.findByRole('button', { name: /account menu for john doe/i });
    fireEvent.click(accountButton);
    expect(screen.getByRole('menu')).toHaveTextContent(/john doe/i);
    expect(screen.getByRole('menu')).toHaveTextContent(/user/i);

    fireEvent.click(screen.getByRole('menuitem', { name: /logout/i }));
    expect(localStorage.getItem('token')).toBeNull();
  });

  it('redirects unauthenticated users from /my-bookings to /login', async () => {
    render(
      <MemoryRouter initialEntries={['/my-bookings']}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByRole('heading', { name: /welcome back/i })).toBeInTheDocument();
  });

  it('prevents normal users from accessing /admin', async () => {
    localStorage.setItem('token', 'user.token');
    localStorage.setItem(
      'user',
      JSON.stringify({ id: 'u1', name: 'Normal User', email: 'u@example.com', role: 'user' })
    );

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <App />
      </MemoryRouter>
    );

    expect(
      await screen.findByRole('heading', { name: /discover experiences worth remembering/i })
    ).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /admin dashboard/i })).not.toBeInTheDocument();
  });

  it('renders Continue with Google on Login and Register pages and handles unconfigured client ID', async () => {
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', '');
    const { unmount } = render(
      <MemoryRouter initialEntries={['/login']}>
        <App />
      </MemoryRouter>
    );

    const loginGoogleBtn = screen.getByRole('button', { name: /continue with google/i });
    expect(loginGoogleBtn).toBeInTheDocument();
    fireEvent.click(loginGoogleBtn);
    expect(await screen.findByRole('alert')).toHaveTextContent(/VITE_GOOGLE_CLIENT_ID/i);
    unmount();

    render(
      <MemoryRouter initialEntries={['/register']}>
        <App />
      </MemoryRouter>
    );
    expect(screen.getByRole('button', { name: /continue with google/i })).toBeInTheDocument();
    vi.unstubAllEnvs();
  });

  it('authenticates with Google credential, stores JWT, and handles backend errors', async () => {
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'test-client-id');
    let capturedCallback;
    window.google = {
      accounts: {
        id: {
          initialize: vi.fn(({ callback }) => {
            capturedCallback = callback;
          }),
          renderButton: vi.fn(),
          prompt: vi.fn(),
        },
      },
    };

    authService.googleLogin.mockResolvedValueOnce({
      success: true,
      data: {
        user: { id: 'g1', name: 'Google User', email: 'g@example.com', role: 'user' },
        token: 'google.app.jwt',
      },
    });

    const { unmount } = render(
      <MemoryRouter initialEntries={['/login']}>
        <App />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(capturedCallback).toBeTypeOf('function');
      expect(window.google.accounts.id.renderButton).toHaveBeenCalledWith(
        expect.any(HTMLElement),
        expect.objectContaining({ text: 'continue_with' })
      );
    });

    await capturedCallback({ credential: 'mock-google-id-token' });

    await waitFor(() => {
      expect(authService.googleLogin).toHaveBeenCalledWith('mock-google-id-token');
      expect(localStorage.getItem('token')).toBe('google.app.jwt');
    });
    unmount();

    // Error handling when Google auth fails
    localStorage.clear();
    authService.googleLogin.mockRejectedValueOnce({
      response: { data: { message: 'Invalid Google authentication token' } },
    });

    render(
      <MemoryRouter initialEntries={['/login']}>
        <App />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(capturedCallback).toBeTypeOf('function');
      expect(window.google.accounts.id.renderButton).toHaveBeenCalledWith(
        expect.any(HTMLElement),
        expect.objectContaining({ text: 'continue_with' })
      );
    });

    await capturedCallback({ credential: 'bad-token' });
    expect(await screen.findByRole('alert')).toHaveTextContent(/invalid google authentication token/i);

    delete window.google;
    vi.unstubAllEnvs();
  });
});
