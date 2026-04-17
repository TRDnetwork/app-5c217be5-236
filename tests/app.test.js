import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import App from '../src/App';
import { createClient } from '@supabase/supabase-js';

// Mock Supabase
vi.mock('@supabase/supabase-js', () => {
  const mockSupabase = {
    auth: {
      onAuthStateChange: vi.fn(),
      signInWithPassword: vi.fn(),
      signUp: vi.fn(),
      signOut: vi.fn(),
    },
    from: vi.fn(() => ({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn(),
      maybeSingle: vi.fn(),
      order: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
    })),
    functions: {
      invoke: vi.fn(),
    },
  };
  return {
    createClient: vi.fn(() => mockSupabase),
  };
});

describe('App', () => {
  it('renders auth form when user is not logged in', async () => {
    const supabase = createClient('http://localhost', 'anon-key');
    supabase.auth.onAuthStateChange.mockImplementation((callback) => {
      callback('SIGNED_OUT', null);
      return { data: { subscription: null } };
    });

    render(<App />);

    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /sign up/i })).toBeInTheDocument();
  });

  it('renders pricing page for free tier user', async () => {
    const supabase = createClient('http://localhost', 'anon-key');
    supabase.auth.onAuthStateChange.mockImplementation((callback) => {
      callback('SIGNED_IN', { user: { id: '123', email: 'test@test.com' } });
      return { data: { subscription: null } };
    });

    supabase.from().select().eq().single.mockResolvedValueOnce({
      data: { tier: 'free' },
      error: null,
    });

    render(<App />);

    expect(screen.getByText(/choose your plan/i)).toBeInTheDocument();
    expect(screen.getByText(/free/i)).toBeInTheDocument();
    expect(screen.getByText(/\$0\/month/i)).toBeInTheDocument();
    expect(screen.getByText(/pro/i)).toBeInTheDocument();
    expect(screen.getByText(/\$19\/month/i)).toBeInTheDocument();
  });

  it('renders dashboard for pro user', async () => {
    const supabase = createClient('http://localhost', 'anon-key');
    supabase.auth.onAuthStateChange.mockImplementation((callback) => {
      callback('SIGNED_IN', { user: { id: '123', email: 'test@test.com' } });
      return { data: { subscription: null } };
    });

    supabase.from().select().eq().single.mockResolvedValueOnce({
      data: { tier: 'pro' },
      error: null,
    });

    render(<App />);

    expect(screen.getByText(/billing dashboard/i)).toBeInTheDocument();
    expect(screen.getByText(/subscription status/i)).toBeInTheDocument();
    expect(screen.getByText(/pro plan/i)).toBeInTheDocument();
  });

  it('handles sign up flow', async () => {
    const supabase = createClient('http://localhost', 'anon-key');
    const signUpMock = vi.fn().mockResolvedValue({ error: null });
    supabase.auth.signUp = signUpMock;

    supabase.auth.onAuthStateChange.mockImplementation((callback) => {
      callback('SIGNED_OUT', null);
      return { data: { subscription: null } };
    });

    render(<App />);

    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: 'test@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/password/i), {
      target: { value: 'password123' },
    });
    fireEvent.click(screen.getByRole('button', { name: /sign up/i }));

    expect(signUpMock).toHaveBeenCalled();
  });

  it('handles checkout button click for pro plan', async () => {
    const supabase = createClient('http://localhost', 'anon-key');
    supabase.auth.onAuthStateChange.mockImplementation((callback) => {
      callback('SIGNED_IN', { user: { id: '123', email: 'test@test.com' } });
      return { data: { subscription: null } };
    });

    supabase.from().select().eq().single.mockResolvedValueOnce({
      data: { tier: 'free' },
      error: null,
    });

    const invokeMock = vi.fn().mockResolvedValue({ data: { url: 'https://checkout.stripe.com' } });
    supabase.functions.invoke = invokeMock;

    render(<App />);

    const checkoutButton = screen.getByRole('button', { name: /get started/i });
    fireEvent.click(checkoutButton);

    expect(invokeMock).toHaveBeenCalledWith('create-checkout-session', {
      body: { priceId: expect.stringContaining('price_'), userId: '123' },
    });
  });
});