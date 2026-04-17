import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.7";

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const supabaseServiceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);

// Price IDs mapping - kept server-side only
const PRICE_IDS = {
  pro: Deno.env.get("STRIPE_PRICE_ID_PRO"),
  enterprise: Deno.env.get("STRIPE_PRICE_ID_ENTERPRISE"),
};

// Validate required price IDs at startup
if (!PRICE_IDS.pro) {
  console.error("Missing STRIPE_PRICE_ID_PRO environment variable");
  Deno.exit(1);
}

if (!PRICE_IDS.enterprise) {
  console.error("Missing STRIPE_PRICE_ID_ENTERPRISE environment variable");
  Deno.exit(1);
}

// Add rate limiting
const rateLimit = new Map();
const RATE_LIMIT_WINDOW = 60000; // 1 minute
const RATE_LIMIT_COUNT = 10; // 10 requests per minute

serve(async (req) => {
  if (req.method !== "POST") {
    return new Response("Method Not Allowed", { status: 405 });
  }

  const clientIP = req.headers.get("x-forwarded-for") || "unknown";
  const now = Date.now();
  
  // Implement rate limiting
  const requests = rateLimit.get(clientIP) || [];
  const validRequests = requests.filter(timestamp => now - timestamp < RATE_LIMIT_WINDOW);
  
  if (validRequests.length >= RATE_LIMIT_COUNT) {
    return new Response("Rate limit exceeded", { status: 429 });
  }
  
  validRequests.push(now);
  rateLimit.set(clientIP, validRequests);

  const { data: { user } } = await supabase.auth.getUserByCookie(req);
  
  if (!user) {
    return new Response("Unauthorized", { status: 401 });
  }

  try {
    const { plan } = await req.json();
    
    if (!plan || !['pro', 'enterprise'].includes(plan)) {
      return new Response("Invalid plan", { status: 400 });
    }

    const priceId = PRICE_IDS[plan as keyof typeof PRICE_IDS];
    
    if (!priceId) {
      return new Response("Price not configured", { status: 500 });
    }

    return new Response(JSON.stringify({ priceId }), {
      headers: { "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error: any) {
    console.error("Error in get-price-id:", error);
    return new Response(`Internal Server Error: ${error.message}`, { status: 500 });
  }
});