import React, { useState } from 'react';

const Checkout = ({ plan, onBack }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleCheckout = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/functions/create-stripe-checkout-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan }),
      });

      const { sessionId } = await response.json();

      if (!sessionId) {
        throw new Error('Failed to create checkout session');
      }

      // Redirect to Stripe Checkout
      const stripe = await loadStripe(process.env.REACT_APP_STRIPE_PUBLISHABLE_KEY);
      await stripe.redirectToCheckout({ sessionId });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Dynamically load Stripe.js
  const loadStripe = (publishableKey) => {
    if (window.Stripe) {
      return Promise.resolve(window.Stripe(publishableKey));
    }

    return import('https://js.stripe.com/v3/')
      .then((stripeJS) => {
        window.Stripe = stripeJS.loadStripe;
        return window.Stripe(publishableKey);
      });
  };

  const planDetails = {
    pro: { price: '$19', name: 'Pro' },
    enterprise: { price: '$99', name: 'Enterprise' }
  };

  return (
    <div className="checkout-container">
      <h2>Subscribe to {planDetails[plan].name}</h2>
      <p>You will be charged {planDetails[plan].price} per month.</p>
      
      {error && <div className="error-message">{error}</div>}
      
      <div className="checkout-actions">
        <button onClick={onBack} disabled={loading} className="btn btn-outline">
          Back
        </button>
        <button onClick={handleCheckout} disabled={loading} className="btn btn-primary">
          {loading ? 'Processing...' : 'Subscribe Now'}
        </button>
      </div>
    </div>
  );
};

export default Checkout;