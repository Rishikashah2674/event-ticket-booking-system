import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import App from '../src/App';
import * as eventService from '../src/services/eventService';

vi.mock('../src/services/eventService', () => ({
  getEvents: vi.fn().mockResolvedValue({ success: true, count: 0, data: { events: [] } }),
  createEvent: vi.fn(),
  updateEvent: vi.fn(),
  deleteEvent: vi.fn(),
  addSeats: vi.fn(),
}));

describe('App', () => {
  it('renders the EventPass brand and upcoming events hero', async () => {
    render(
      <MemoryRouter>
        <App />
      </MemoryRouter>
    );

    expect(screen.getByRole('link', { name: /eventpass/i })).toBeInTheDocument();
    expect(
      await screen.findByRole('heading', { name: /discover experiences worth remembering/i })
    ).toBeInTheDocument();
  });
});
