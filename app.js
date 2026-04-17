import { setupRealtime, teardownRealtime } from './realtime.js';

// Initialize Supabase client
const supabase = typeof window !== 'undefined' 
  ? window.__SUPABASE_URL__ && window.__SUPABASE_ANON_KEY__
    ? import('https://esm.sh/@supabase/supabase-js@2').then(m => 
        m.createClient(window.__SUPABASE_URL__, window.__SUPABASE_ANON_KEY__)
      )
    : Promise.resolve(null)
  : Promise.resolve(null);

// DOM Elements
const loadingEl = document.getElementById('loading');
const appEl = document.getElementById('app');
const mainContent = document.getElementById('main-content');
const authControls = document.getElementById('auth-controls');

// Feature flags and pricing
const PRICING = {
  pro: { price: 19, priceId: 'price_1OZQqJFj98VjXQGxkVbKZ9Xj' },
  enterprise: { price: 99, priceId: 'price_1OZQqKFj98VjXQGx56789abc' }
};

const FEATURES = {
  free: ['Basic analytics', 'Up to 100 subscribers', 'Email support'],
  pro: ['Advanced analytics', 'Up to 10,000 subscribers', 'Priority support', 'Custom domains'],
  enterprise: ['Unlimited analytics', 'Unlimited subscribers', '24/7 phone support', 'Dedicated account manager', 'SLA guarantee']
};

// Initialize app
async function init() {
  let currentUser = null;

  try {
    const supabaseClient = await supabase;
    if (!supabaseClient) {
      showError('Supabase credentials not injected');
      return;
    }

    // Handle auth state changes
    supabaseClient.auth.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
        currentUser = session?.user || null;
        await renderApp(supabaseClient, currentUser);
        setupRealtime(supabaseClient, () => handleDataChange(supabaseClient, currentUser));
      } else if (event === 'SIGNED_OUT') {
        currentUser = null;
        teardownRealtime();
        renderAuth();
      }
    });

    // Try to get session (wrapped in try-catch for sandbox security)
    try {
      const { data: { session } } = await supabaseClient.auth.getSession();
      currentUser = session?.user || null;
    } catch (error) {
      console.warn('Auth session access blocked (sandbox mode)', error);
      currentUser = null;
    }

    await renderApp(supabaseClient, currentUser);
  } catch (error) {
    console.error('Init failed:', error);
    showError(`Application failed to initialize: ${error.message}`);
  } finally {
    // Always ensure loading is hidden and app is shown
    if (loadingEl && appEl) {
      loadingEl.style.display = 'none';
      appEl.style.display = 'block';
    }
  }
}

async function renderApp(supabaseClient, currentUser) {
  if (!currentUser) {
    renderAuth();
    return;
  }

  try {
    const { data: profile, error } = await supabaseClient
      .from('app_2139_profiles')
      .select('tier')
      .eq('user_id', currentUser.id)
      .single();

    if (error) throw error;

    const userTier = profile?.tier || 'free';
    renderDashboard(supabaseClient, currentUser, userTier);
  } catch (error) {
    console.error('Failed to load profile:', error);
    showError(`Failed to load profile: ${error.message}`);
  }
}

function renderAuth() {
  authControls.innerHTML = '';

  mainContent.innerHTML = `
    <div class="auth-form">
      <h2>Welcome to SubFlow</h2>
      <form id="auth-form">
        <div class="form-group">
          <label for="email">Email</label>
          <input type="email" id="email" required placeholder="you@example.com" />
        </div>
        <div class="form-group">
          <label for="password">Password</label>
          <input type="password" id="password" required placeholder="••••••••" />
        </div>
        <div class="btn-group">
          <button type="button" id="sign-up" class="btn btn-primary">Sign Up</button>
          <button type="button" id="sign-in" class="btn btn-outline">Sign In</button>
        </div>
        <div id="auth-error" class="auth-error" style="display: none;"></div>
      </form>
    </div>
  `;

  document.getElementById('sign-up').addEventListener('click', signUp);
  document.getElementById('sign-in').addEventListener('click', signIn);
}

async function signUp() {
  const email = document.getElementById('email').value;
  const password = document.getElementById('password').value;
  const errorEl = document.getElementById('auth-error');

  if (!email || !password) {
    showError(errorEl, 'Please fill in all fields');
    return;
  }

  try {
    const supabaseClient = await supabase;
    const { error } = await supabaseClient.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: window.location.origin,
        data: {
          full_name: email.split('@')[0],
          avatar_url: null
        }
      }
    });

    if (error) throw error;

    showSuccess(errorEl, 'Check your email for the confirmation link!');
    setTimeout(() => {
      errorEl.style.display = 'none';
    }, 3000);
  } catch (error) {
    showError(errorEl, error.message);
  }
}

async function signIn() {
  const email = document.getElementById('email').value;
  const password = document.getElementById('password').value;
  const errorEl = document.getElementById('auth-error');

  if (!email || !password) {
    showError(errorEl, 'Please fill in all fields');
    return;
  }

  try {
    const supabaseClient = await supabase;
    const { error } = await supabaseClient.auth.signInWithPassword({
      email,
      password
    });

    if (error) throw error;
  } catch (error) {
    showError(errorEl, error.message);
  }
}

function renderDashboard(supabaseClient, user, tier) {
  const signOutBtn = document.createElement('button');
  signOutBtn.textContent = 'Sign Out';
  signOutBtn.className = 'btn btn-outline';
  signOutBtn.addEventListener('click', async () => {
    const client = await supabase;
    await client.auth.signOut();
  });
  authControls.innerHTML = '';
  authControls.appendChild(signOutBtn);

  if (tier === 'free') {
    renderPricingPage(supabaseClient, user);
  } else {
    renderBillingDashboard(supabaseClient, user, tier);
  }
}

function renderPricingPage(supabaseClient, user) {
  mainContent.innerHTML = `
    <h1>Choose Your Plan</h1>
    <p class="text-dim">Upgrade to unlock powerful features for your business.</p>
    <div class="pricing-container">
      <div class="pricing-card">
        <h3>Free</h3>
        <div class="price">$0<span>/month</span></div>
        <ul>
          ${FEATURES.free.map(f => `<li>${f}</li>`).join('')}
        </ul>
        <button disabled class="btn btn-outline">Current Plan</button>
      </div>
      <div class="pricing-card featured">
        <h3>Pro</h3>
        <div class="price">$19<span>/month</span></div>
        <ul>
          ${FEATURES.pro.map(f => `<li>${f}</li>`).join('')}
        </ul>
        <button id="checkout-pro" class="btn btn-primary">Get Started</button>
      </div>
      <div class="pricing-card">
        <h3>Enterprise</h3>
        <div class="price">$99<span>/month</span></div>
        <ul>
          ${FEATURES.enterprise.map(f => `<li>${f}</li>`).join('')}
        </ul>
        <button id="checkout-enterprise" class="btn btn-outline">Contact Sales</button>
      </div>
    </div>
  `;

  document.getElementById('checkout-pro').addEventListener('click', () => 
    handleCheckout(supabaseClient, user, 'pro')
  );
}

async function handleCheckout(supabaseClient, user, plan) {
  try {
    const priceId = PRICING[plan].priceId;
    
    // Create a checkout session via Supabase function (assumes existence of Stripe webhook integration)
    const { data, error } = await supabaseClient.functions.invoke('create-checkout-session', {
      body: { priceId, userId: user.id }
    });

    if (error) throw error;

    // Redirect to Stripe Checkout
    window.location.href = data.url;
  } catch (error) {
    showError(mainContent, `Checkout failed: ${error.message}`);
  }
}

async function renderBillingDashboard(supabaseClient, user, tier) {
  try {
    // Load subscription
    const { data: subscription, error: subError } = await supabaseClient
      .from('app_2139_subscriptions')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle();

    if (subError) throw subError;

    // Load payment history
    const { data: payments, error: payError } = await supabaseClient
      .from('app_2139_payments')
      .select('amount, currency, status, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(5);

    if (payError) throw payError;

    const status = subscription?.status || 'inactive';
    const periodEnd = subscription?.current_period_end ? new Date(subscription.current_period_end).toLocaleDateString() : '-';

    mainContent.innerHTML = `
      <h1>Billing Dashboard</h1>
      <div class="dashboard">
        <div class="card">
          <h2>
            Subscription Status
            <span class="status-badge ${status}">${status.charAt(0).toUpperCase() + status.slice(1)}</span>
          </h2>
          <div class="plan-features">
            <h3>${tier.charAt(0).toUpperCase() + tier.slice(1)} Plan</h3>
            <ul>
              ${FEATURES[tier].map(f => `<li>${f}</li>`).join('')}
            </ul>
          </div>
          ${subscription ? `
            <p><strong>Current Period:</strong> Ends on ${periodEnd}</p>
          ` : ''}
          <div class="actions">
            <button id="manage-billing" class="btn btn-primary">Manage Billing</button>
            ${tier !== 'free' ? `<button id="cancel-subscription" class="btn btn-outline">Cancel Subscription</button>` : ''}
          </div>
        </div>
        <div class="card">
          <h2>Payment History</h2>
          <div class="payment-history">
            ${payments && payments.length > 0 ? `
              <ul>
                ${payments.map(p => `
                  <li>
                    <span>$${(p.amount/100).toFixed(2)} ${p.currency.toUpperCase()}</span>
                    <span class="status-badge ${p.status}">${p.status}</span>
                  </li>
                `).join('')}
              </ul>
            ` : '<p class="empty-state">No payments yet</p>'}
          </div>
        </div>
      </div>
    `;

    document.getElementById('manage-billing').addEventListener('click', async () => {
      try {
        const { data, error } = await supabaseClient.functions.invoke('create-billing-portal', {
          body: { returnUrl: window.location.href }
        });
        if (error) throw error;
        window.location.href = data.url;
      } catch (err) {
        showError(mainContent, `Failed to open billing portal: ${err.message}`);
      }
    });

    const cancelBtn = document.getElementById('cancel-subscription');
    if (cancelBtn) {
      cancelBtn.addEventListener('click', async () => {
        if (!confirm('Are you sure you want to cancel your subscription?')) return;
        try {
          await supabaseClient.functions.invoke('cancel-subscription', {
            body: { subscriptionId: subscription.id }
          });
          alert('Subscription scheduled for cancellation at period end.');
        } catch (err) {
          showError(mainContent, `Failed to cancel: ${err.message}`);
        }
      });
    }
  } catch (error) {
    console.error('Failed to render dashboard:', error);
    showError(mainContent, `Failed to load dashboard: ${error.message}`);
  }
}

function showError(el, message) {
  if (el && typeof el === 'object' && el.innerHTML !== undefined) {
    el.innerHTML = `<div class="auth-error">${message}</div>`;
  } else {
    console.error('Error:', message);
  }
}

function showSuccess(el, message) {
  el.textContent = message;
  el.style.color = '#065f46';
  el.style.display = 'block';
}

async function handleDataChange(supabaseClient, currentUser) {
  if (currentUser) {
    await renderApp(supabaseClient, currentUser);
  }
}

// Start the app
init();