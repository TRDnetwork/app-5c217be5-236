import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.7";
import { stripe } from "https://esm.sh/stripe@14.1.0?no-check";

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const supabaseServiceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);

// SECURITY FIX: Validate required environment variables
const stripeSecretKey = Deno.env.get("STRIPE_SECRET_KEY");
const domainUrl = Deno.env.get("DOMAIN_URL");

if (!stripeSecretKey) {
  console.error("Missing STRIPE_SECRET_KEY environment variable");
  Deno.exit(1);
}

if (!domainUrl) {
  console.error("Missing DOMAIN_URL environment variable");
  Deno.exit(1);
}

const stripeClient = new stripe.Stripe(stripeSecretKey, {
  apiVersion: "2023-10-16",
  maxNetworkRetries: 2,
});

// Price IDs mapping - SECURITY FIX: Validate required price IDs
const PRICE_IDS = {
  pro: Deno.env.get("STRIPE_PRICE_ID_PRO"),
  enterprise: Deno.env.get("STRIPE_PRICE_ID_ENTERPRISE"),
};

// SECURITY FIX: Validate that required price IDs are set
if (!PRICE_IDS.pro) {
  console.error("Missing STRIPE_PRICE_ID_PRO environment variable");
  Deno.exit(1);
}

if (!PRICE_IDS.enterprise) {
  console.error("Missing STRIPE_PRICE_ID_ENTERPRISE environment variable");
  Deno.exit(1);
}

// SECURITY FIX: Add rate limiting
const checkoutRateLimit = new Map();
const RATE_LIMIT_WINDOW = 60000; // 1 minute
const RATE_LIMIT_COUNT = 5; // 5 requests per minute

serve(async (req) => {
  if (req.method !== "POST") {
    return new Response("Method Not Allowed", { status: 405 });
  }

  const clientIP = req.headers.get("x-forwarded-for") || "unknown";
  const now = Date.now();
  
  // SECURITY FIX: Implement rate limiting
  const requests = checkoutRateLimit.get(clientIP) || [];
  // Remove timestamps outside the window
  const validRequests = requests.filter(timestamp => now - timestamp < RATE_LIMIT_WINDOW);
  
  if (validRequests.length >= RATE_LIMIT_COUNT) {
    return new Response("Rate limit exceeded", { status: 429 });
  }
  
  validRequests.push(now);
  checkoutRateLimit.set(clientIP, validRequests);

  const { data: { user } } = await supabase.auth.getUserByCookie(req);

  if (!user) {
    return new Response("Unauthorized", { status: 401 });
  }

  const { data: profile, error: profileError } = await supabase
    .from("app_2139_profiles")
    .select("stripe_customer_id")
    .eq("user_id", user.id)
    .single();

  if (profileError) {
    console.error("Profile fetch error:", profileError);
    return new Response("Profile fetch failed", { status: 500 });
  }

  const { plan } = await req.json();
  const priceId = PRICE_IDS[plan as keyof typeof PRICE_IDS];

  if (!priceId) {
    return new Response("Invalid plan", { status: 400 });
  }

  let customerId = profile.stripe_customer_id;

  if (!customerId) {
    const customer = await stripeClient.customers.create({
      email: user.email,
    });
    customerId = customer.id;

    const { error: updateError } = await supabase
      .from("app_2139_profiles")
      .update({ stripe_customer_id: customerId })
      .eq("user_id", user.id);

    if (updateError) {
      console.error("Failed to save customer ID:", updateError);
      return new Response("Internal Server Error", { status: 500 });
    }
  }

  const session = await stripeClient.checkout.sessions.create({
    payment_method_types: ["card"],
    customer: customerId,
    line_items: [
      {
        price: priceId,
        quantity: 1,
      },
    ],
    mode: "subscription",
    success_url: `${domainUrl}/dashboard?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${domainUrl}/pricing`,
    metadata: {
      user_id: user.id,
      plan,
    },
  });

  return new Response(JSON.stringify({ sessionId: session.id }), {
    headers: { "Content-Type": "application/json" },
    status: 200,
  });
});