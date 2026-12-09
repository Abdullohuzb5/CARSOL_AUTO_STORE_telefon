// Supabase Edge Functions run in Deno, which natively supports npm: specifiers.
// @ts-ignore -- Local TypeScript tooling may not load Deno/npm module declarations.
import { createClient } from "npm:@supabase/supabase-js@2";

declare const Deno: {
  serve: (handler: (request: Request) => Response | Promise<Response>) => void;
  env: { get: (name: string) => string | undefined };
};

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (request.method !== "POST") {
    return Response.json({ error: "Method not allowed" }, {
      status: 405,
      headers: corsHeaders,
    });
  }

  const authorization = request.headers.get("Authorization");
  if (!authorization) {
    return Response.json({ error: "Unauthorized" }, {
      status: 401,
      headers: corsHeaders,
    });
  }

  const url = Deno.env.get("SUPABASE_URL");
  const publishableKey =
    Deno.env.get("SUPABASE_PUBLISHABLE_KEY") ||
    Deno.env.get("SUPABASE_ANON_KEY");
  const elevatedKey =
    Deno.env.get("SUPABASE_SECRET_KEY") ||
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !publishableKey || !elevatedKey) {
    console.error("Supabase admin invitation secrets are not configured.");
    return Response.json({ error: "Server noto‘g‘ri sozlangan." }, {
      status: 500,
      headers: corsHeaders,
    });
  }

  const callerClient = createClient(url, publishableKey, {
    global: { headers: { Authorization: authorization } },
  });
  const { data: callerData, error: callerError } =
    await callerClient.auth.getUser();
  if (callerError || !callerData.user) {
    return Response.json({ error: "Unauthorized" }, {
      status: 401,
      headers: corsHeaders,
    });
  }

  const adminClient = createClient(url, elevatedKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: callerProfile, error: profileError } = await adminClient
    .from("profiles")
    .select("role")
    .eq("id", callerData.user.id)
    .single();
  if (profileError || callerProfile.role !== "admin") {
    return Response.json({ error: "Faqat admin taklif yuborishi mumkin." }, {
      status: 403,
      headers: corsHeaders,
    });
  }

  let body: { email?: string; name?: string; phone?: string };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "So‘rov ma’lumoti noto‘g‘ri." }, {
      status: 400,
      headers: corsHeaders,
    });
  }

  const email = String(body.email || "").trim().toLowerCase();
  const name = String(body.name || "").trim();
  const phone = String(body.phone || "").trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || name.length < 2) {
    return Response.json({ error: "Admin ismi yoki email noto‘g‘ri." }, {
      status: 400,
      headers: corsHeaders,
    });
  }

  const origin = request.headers.get("Origin");
  const { data: invited, error: inviteError } =
    await adminClient.auth.admin.inviteUserByEmail(email, {
      data: { name, phone },
      ...(origin ? { redirectTo: origin } : {}),
    });
  if (inviteError) {
    return Response.json({ error: inviteError.message }, {
      status: 400,
      headers: corsHeaders,
    });
  }

  const { error: saveProfileError } = await adminClient
    .from("profiles")
    .upsert({
      id: invited.user.id,
      name,
      phone,
      role: "admin",
      is_primary: false,
    });
  if (saveProfileError) {
    console.error("Could not save invited admin profile:", saveProfileError);
    await adminClient.auth.admin.deleteUser(invited.user.id);
    return Response.json({ error: "Admin profili saqlanmadi." }, {
      status: 500,
      headers: corsHeaders,
    });
  }

  return Response.json({ invited: true }, { headers: corsHeaders });
});
