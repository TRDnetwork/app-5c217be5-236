# Test Suite for SubFlow

## How to Run

1. Install dependencies:
```bash
npm install vitest jsdom @testing-library/react @testing-library/dom
```

2. Run tests:
```bash
npm test
# or
npx vitest
```

## Test Coverage

### `app.test.js`
- Tests the main application flow including authentication states
- Verifies rendering of auth form, pricing page, and dashboard
- Tests user interactions: sign up, sign in, and checkout initiation
- Mocks Supabase client to isolate frontend logic
- Ensures proper conditional rendering based on subscription tier

### `api.test.js`
- Tests Supabase database queries and RLS (Row Level Security) enforcement
- Verifies secure data access patterns for profiles, subscriptions, and payments
- Tests function invocations for payment processing
- Validates query construction and parameter binding
- Confirms that users can only access their own data due to RLS policies
- Tests error handling for unauthorized data access attempts
```