import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import Home from './Home';
import api from '../api/axios';

vi.mock('../api/axios', () => ({
  default: {
    get: vi.fn(),
  },
}));

const futureStart = new Date(Date.now() + 86400000 * 5).toISOString();
const futureEnd = new Date(Date.now() + 86400000 * 6).toISOString();
const pastStart = new Date(Date.now() - 86400000 * 10).toISOString();
const pastEnd = new Date(Date.now() - 86400000 * 9).toISOString();

const mockEvents = [
  {
    id: 'ev-1',
    title: 'Lagos Tech Gala',
    venue_name: 'Landmark Centre',
    start_date: futureStart,
    end_date: futureEnd,
    is_paid: true,
    price: 5000,
    currency: 'NGN',
  },
  {
    id: 'ev-2',
    title: 'Archive Jazz Night',
    venue_name: 'Civic Hall',
    start_date: pastStart,
    end_date: pastEnd,
    is_paid: false,
    price: 0,
    currency: 'USD',
  },
];

describe('Home Discovery Page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders events with dynamic currency and filters via search bar', async () => {
    api.get.mockResolvedValueOnce({ data: { results: mockEvents } });

    render(
      <MemoryRouter>
        <Home />
      </MemoryRouter>
    );

    expect(await screen.findByText('Lagos Tech Gala')).toBeInTheDocument();
    expect(screen.getByText('₦5,000')).toBeInTheDocument();
    expect(screen.getByText('Archive Jazz Night')).toBeInTheDocument();

    const searchInput = screen.getByLabelText(/search events/i);
    fireEvent.change(searchInput, { target: { value: 'Landmark' } });

    expect(screen.getByText('Lagos Tech Gala')).toBeInTheDocument();
    expect(screen.queryByText('Archive Jazz Night')).not.toBeInTheDocument();

    fireEvent.change(searchInput, { target: { value: 'nonexistent-xyz' } });
    expect(screen.getByText('No matching events')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /reset filters/i }));
    expect(screen.getByText('Archive Jazz Night')).toBeInTheDocument();
  });

  it('shows error empty state with retry when API fails', async () => {
    api.get.mockRejectedValueOnce(new Error('Network error'));

    render(
      <MemoryRouter>
        <Home />
      </MemoryRouter>
    );

    expect(await screen.findByText("Couldn't load events")).toBeInTheDocument();

    api.get.mockResolvedValueOnce({ data: { results: [mockEvents[0]] } });
    fireEvent.click(screen.getByRole('button', { name: /try again/i }));

    await waitFor(() => {
      expect(screen.getByText('Lagos Tech Gala')).toBeInTheDocument();
    });
  });
});
