import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import Navbar from './Navbar';
import { useAuth } from '../hooks/useAuth';
import { useTheme } from '../context/ThemeContext';

// Mock useAuth hook
vi.mock('../hooks/useAuth', () => ({
  useAuth: vi.fn(),
}));

// Mock useTheme hook
vi.mock('../context/ThemeContext', () => ({
  useTheme: vi.fn(),
}));

describe('Navbar Component', () => {
  const mockLogout = vi.fn();
  const mockToggleTheme = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    useTheme.mockReturnValue({
      theme: 'dark',
      toggleTheme: mockToggleTheme,
    });
  });

  it('renders login and register links when user is not authenticated', () => {
    useAuth.mockReturnValue({
      user: null,
      logout: mockLogout,
    });

    render(
      <MemoryRouter>
        <Navbar />
      </MemoryRouter>
    );

    expect(screen.getAllByText('LOGIN').length).toBeGreaterThan(0);
    expect(screen.getAllByText('JOIN NEO').length).toBeGreaterThan(0);
    expect(screen.queryByText('LOGOUT')).not.toBeInTheDocument();
  });

  it('renders user details and attendee links when user role is ATTENDEE', () => {
    useAuth.mockReturnValue({
      user: { username: 'john_doe', role: 'ATTENDEE', email: 'john@example.com' },
      logout: mockLogout,
    });

    render(
      <MemoryRouter>
        <Navbar />
      </MemoryRouter>
    );

    expect(screen.getAllByText('john_doe').length).toBeGreaterThan(0);
    expect(screen.getAllByText('ATTENDEE').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Dashboard').length).toBeGreaterThan(0);
    expect(screen.queryByText('LOGIN')).not.toBeInTheDocument();
  });

  it('renders vendor links when user role is VENDOR', () => {
    useAuth.mockReturnValue({
      user: { username: 'vendor_shop', role: 'VENDOR', email: 'vendor@example.com', vendor_business_id: '123' },
      logout: mockLogout,
    });

    render(
      <MemoryRouter>
        <Navbar />
      </MemoryRouter>
    );

    expect(screen.getAllByText('vendor_shop').length).toBeGreaterThan(0);
    expect(screen.getAllByText('VENDOR').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Dashboard').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Portfolio').length).toBeGreaterThan(0);
  });

  it('renders owner links when user role is OWNER', () => {
    useAuth.mockReturnValue({
      user: { username: 'event_owner', role: 'OWNER', email: 'owner@example.com' },
      logout: mockLogout,
    });

    render(
      <MemoryRouter>
        <Navbar />
      </MemoryRouter>
    );

    expect(screen.getAllByText('event_owner').length).toBeGreaterThan(0);
    expect(screen.getAllByText('OWNER').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Events').length).toBeGreaterThan(0);
  });

  it('calls toggleTheme when the theme button is clicked', () => {
    useAuth.mockReturnValue({
      user: null,
      logout: mockLogout,
    });

    render(
      <MemoryRouter>
        <Navbar />
      </MemoryRouter>
    );

    const themeBtn = screen.getAllByRole('button', { name: /toggle theme/i })[0];
    fireEvent.click(themeBtn);

    expect(mockToggleTheme).toHaveBeenCalledTimes(1);
  });

  it('calls logout when the logout button is clicked', () => {
    useAuth.mockReturnValue({
      user: { username: 'test_user', role: 'ATTENDEE', email: 'test@example.com' },
      logout: mockLogout,
    });

    render(
      <MemoryRouter>
        <Navbar />
      </MemoryRouter>
    );

    const logoutBtn = screen.getAllByRole('button', { name: /log out/i })[0];
    fireEvent.click(logoutBtn);

    expect(mockLogout).toHaveBeenCalledTimes(1);
  });
});
