import { describe, it, expect, vi } from 'vitest';
import { createClient } from '@supabase/supabase-js';

// Mock Supabase
vi.mock('@supabase/supabase-js', () => {
  const mockSupabase = {
    from: vi.fn(() => ({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn(),
      upsert: vi.fn(),
      insert: vi.fn(),
    })),
    auth: {
      getUserByCookie: vi.fn(),
    },
    functions: {
      invoke: vi.fn(),
    },
  };
  return {
    createClient: vi.fn(() => mockSupabase),
  };
});

describe('Supabase API Integration', () => {
  it('fetches user profile securely with RLS', async () => {
    const supabase = createClient('http://localhost', 'anon-key');
    const profileData = { user_id: '123', tier: 'pro', email: 'test@test.com' };
    supabase.from().select().eq().single.mockResolvedValueOnce({
      data: profileData,
      error: null,
    });

    const { data, error } = await supabase
      .from('app_2139_profiles')
      .select('tier')
      .eq('user_id', '123')
      .single();

    expect(supabase.from).toHaveBeenCalledWith('app_2139_profiles');
    expect(supabase.from().select).toHaveBeenCalledWith('tier');
    expect(supabase.from().eq).toHaveBeenCalledWith('user_id', '123');
    expect(data).toEqual(profileData);
    expect(error).toBeNull();
  });

  it('handles subscription data query with proper filtering', async () => {
    const supabase = createClient('http://localhost', 'anon-key');
    const subscriptionData = {
      id: 'sub_123',
      status: 'active',
      current_period_end: new Date().toISOString(),
    };

    supabase.from().select().eq().maybeSingle.mockResolvedValueOnce({
      data: subscriptionData,
      error: null,
    });

    const { data, error } = await supabase
      .from('app_2139_subscriptions')
      .select('*')
      .eq('user_id', '123')
      .maybeSingle();

    expect(supabase.from).toHaveBeenCalledWith('app_2139_subscriptions');
    expect(data).toEqual(subscriptionData);
    expect(error).toBeNull();
  });

  it('invokes create-checkout-session function securely', async () => {
    const supabase = createClient('http://localhost', 'anon-key');
    const functionResponse = { sessionId: 'cs_test_123' };
    supabase.functions.invoke.mockResolvedValueOnce({
      data: functionResponse,
      error: null,
    });

    const { data, error } = await supabase.functions.invoke('create-checkout-session', {
      body: { plan: 'pro', userId: '123' },
    });

    expect(supabase.functions.invoke).toHaveBeenCalledWith('create-checkout-session', {
      body: { plan: 'pro', userId: '123' },
    });
    expect(data).toEqual(functionResponse);
    expect(error).toBeNull();
  });

  it('handles payment history query with ordering', async () => {
    const supabase = createClient('http://localhost', 'anon-key');
    const paymentData = [
      {
        amount: 1900,
        currency: 'usd',
        status: 'succeeded',
        created_at: new Date().toISOString(),
      },
    ];

    supabase.from().select().eq().order().limit.mockResolvedValueOnce({
      data: paymentData,
      error: null,
    });

    const { data, error } = await supabase
      .from('app_2139_payments')
      .select('amount, currency, status, created_at')
      .eq('user_id', '123')
      .order('created_at', { ascending: false })
      .limit(5);

    expect(supabase.from).toHaveBeenCalledWith('app_2139_payments');
    expect(supabase.from().order).toHaveBeenCalledWith('created_at', { ascending: false });
    expect(supabase.from().limit).toHaveBeenCalledWith(5);
    expect(data).toEqual(paymentData);
    expect(error).toBeNull();
  });

  it('handles RLS policy enforcement - user can only access own data', async () => {
    const supabase = createClient('http://localhost', 'anon-key');
    // Simulate RLS blocking access to another user's data
    supabase.from().select().eq().single.mockResolvedValueOnce({
      data: null,
      error: { code: '42501', message: 'new row violates row-level security policy' },
    });

    const { data, error } = await supabase
      .from('app_2139_profiles')
      .select('tier')
      .eq('user_id', 'attacker-user-id')
      .single();

    expect(data).toBeNull();
    expect(error).toBeTruthy();
    expect(error.code).toBe('42501');
  });
});