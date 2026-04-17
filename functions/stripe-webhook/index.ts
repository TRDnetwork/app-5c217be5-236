import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.7";
import { stripe } from "https://esm.sh/stripe@14.1.0?no-check";

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const supabaseServiceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);

// SECURITY FIX: Validate required environment variables
const stripeSecretKey = Deno.env.get("STRIPE_SECRET_KEY");
const stripeWebhookSecret = Deno.env.get("STRIPE_WEBHOOK_SECRET");

if (!stripeSecretKey) {
  console.error("Missing STRIPE_SECRET_KEY environment variable");
  Deno.exit(1);
}

if (!stripeWebhookSecret) {
  console.error("Missing STRIPE_WEBHOOK_SECRET environment variable");
  Deno.exit(1);
}

const stripeClient = new stripe.Stripe(stripeSecretKey, {
  apiVersion: "2023-10-16",
  maxNetworkRetries: 2,
});

// SECURITY FIX: Add basic rate limiting using in-memory store
const webhookRateLimit = new Map();
const RATE_LIMIT_WINDOW = 60000; // 1 minute
const RATE_LIMIT_COUNT = 10; // 10 requests per minute

serve(async (req) => {
  if (req.method !== "POST") {
    return new Response("Method Not Allowed", { status: 405 });
  }

  const clientIP = req.headers.get("x-forwarded-for") || "unknown";
  const now = Date.now();
  
  // SECURITY FIX: Implement rate limiting
  const requests = webhookRateLimit.get(clientIP) || [];
  // Remove timestamps outside the window
  const validRequests = requests.filter(timestamp => now - timestamp < RATE_LIMIT_WINDOW);
  
  if (validRequests.length >= RATE_LIMIT_COUNT) {
    return new Response("Rate limit exceeded", { status: 429 });
  }
  
  validRequests.push(now);
  webhookRateLimit.set(clientIP, validRequests);

  const sig = req.headers.get("stripe-signature");
  const body = await req.text();

  let event;
  try {
    event = stripeClient.webhooks.constructEvent(body, sig!, stripeWebhookSecret);
  } catch (err: any) {
    console.error(`Webhook signature verification failed: ${err.message}`);
    return new Response(`Webhook Error: ${err.message}`, { status: 400 });
  }

  try {
    switch (event.type) {
      case "customer.subscription.created":
      case "customer.subscription.updated": {
        const subscription = event.data.object as any;
        const customerId = subscription.customer as string;

        const { data: profile, error: profileError } = await supabase
          .from("app_2139_profiles")
          .select("user_id")
          .eq("stripe_customer_id", customerId)
          .single();

        if (profileError || !profile) {
          console.error("Profile not found for customer:", customerId);
          break;
        }

        const { error: upsertError } = await supabase.from("app_2139_subscriptions").upsert(
          {
            user_id: profile.user_id,
            stripe_subscription_id: subscription.id,
            stripe_customer_id: customerId,
            stripe_price_id: subscription.items.data[0].price.id,
            status: subscription.status,
            current_period_start: new Date(subscription.current_period_start * 1000),
            current_period_end: new Date(subscription.current_period_end * 1000),
            cancel_at_period_end: subscription.cancel_at_period_end,
          },
          { onConflict: "stripe_subscription_id" }
        );

        if (upsertError) throw upsertError;

        // Update tier in profile
        const priceId = subscription.items.data[0].price.id;
        let tier = "free";
        if (priceId.includes("pro")) tier = "pro";
        else if (priceId.includes("enterprise")) tier = "enterprise";

        const { error: profileUpdateError } = await supabase
          .from("app_2139_profiles")
          .update({ tier })
          .eq("user_id", profile.user_id);

        if (profileUpdateError) throw profileUpdateError;

        break;
      }

      case "invoice.paid": {
        const invoice = event.data.object as any;
        const customerId = invoice.customer as string;

        const { data: profile } = await supabase
          .from("app_2139_profiles")
          .select("user_id")
          .eq("stripe_customer_id", customerId)
          .single();

        if (!profile) break;

        await supabase.from("app_2139_payments").upsert(
          {
            user_id: profile.user_id,
            stripe_payment_intent_id: invoice.payment_intent,
            amount: invoice.amount_paid,
            currency: invoice.currency,
            status: "succeeded",
          },
          { onConflict: "stripe_payment_intent_id" }
        );
        break;
      }

      case "invoice.payment_failed": {
        const invoice = event.data.object as any;
        const customerId = invoice.customer as string;

        const { data: profile } = await supabase
          .from("app_2139_profiles")
          .select("user_id")
          .eq("stripe_customer_id", customerId)
          .single();

        if (!profile) break;

        await supabase.from("app_2139_payments").upsert(
          {
            user_id: profile.user_id,
            stripe_payment_intent_id: invoice.payment_intent,
            amount: invoice.amount_due,
            currency: invoice.currency,
            status: "failed",
          },
          { onConflict: "stripe_payment_intent_id" }
        );
        break;
      }

      default:
        console.log(`Unhandled event type: ${event.type}`);
    }
  } catch (error: any) {
    console.error("Error processing event:", error);
    return new Response(`Webhook handler failed: ${error.message}`, { status: 500 });
  }

  return new Response("Success", { status: 200 });
});