import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.7";
import { Resend } from "https://esm.sh/resend@2.2.1";

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const supabaseServiceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);

// SECURITY FIX: Validate required environment variables
const resendApiKey = Deno.env.get("RESEND_API_KEY");

if (!resendApiKey) {
  console.error("Missing RESEND_API_KEY environment variable");
  Deno.exit(1);
}

const resend = new Resend(resendApiKey);

// SECURITY FIX: Add rate limiting
const emailRateLimit = new Map();
const RATE_LIMIT_WINDOW = 3600000; // 1 hour
const RATE_LIMIT_COUNT = 5; // 5 emails per hour per user

serve(async (req) => {
  const clientIP = req.headers.get("x-forwarded-for") || "unknown";
  const now = Date.now();
  
  // SECURITY FIX: Implement rate limiting
  const requests = emailRateLimit.get(clientIP) || [];
  // Remove timestamps outside the window
  const validRequests = requests.filter(timestamp => now - timestamp < RATE_LIMIT_WINDOW);
  
  if (validRequests.length >= RATE_LIMIT_COUNT) {
    return new Response("Rate limit exceeded", { status: 429 });
  }

  const { user } = await req.json();

  if (!user?.email) {
    return new Response("Missing user email", { status: 400 });
  }

  // Add user to rate limit tracking
  validRequests.push(now);
  emailRateLimit.set(clientIP, validRequests);

  try {
    const { data: profile, error: profileError } = await supabase
      .from("app_2139_profiles")
      .select("full_name, tier")
      .eq("user_id", user.id)
      .single();

    if (profileError) throw profileError;

    const { data, error } = await resend.emails.send({
      from: "SubFlow <onboarding@resend.dev>",
      to: [user.email],
      subject: "Welcome to SubFlow!",
      html: `
        <h2>Welcome, ${profile.full_name || "there"}!</h2>
        <p>Thank you for signing up to SubFlow. Your <strong>${profile.tier}</strong> plan is now active.</p>
        <p>Start managing your subscription and explore premium features today.</p>
        <p>— The SubFlow Team</p>
      `,
    });

    if (error) {
      console.error("Resend error:", error);
      return new Response(`Email send failed: ${error.message}`, { status: 500 });
    }

    return new Response("Welcome email sent", { status: 200 });
  } catch (error: any) {
    console.error("Handler error:", error);
    return new Response(`Server error: ${error.message}`, { status: 500 });
  }
});