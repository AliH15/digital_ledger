import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/";
  const safeNext = next.startsWith("/") ? next : "/";

  if (code) {
    const supabase = await createClient();
    if (supabase) {
      const { data, error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error && data.user?.email) {
        const metadataName =
          typeof data.user.user_metadata?.business_name === "string"
            ? data.user.user_metadata.business_name.trim()
            : typeof data.user.user_metadata?.full_name === "string"
            ? `${data.user.user_metadata.full_name.trim()}'s Khata`
            : "My Khata Business";

        await prisma.user.upsert({
          where: { id: data.user.id },
          update: { email: data.user.email },
          create: {
            id: data.user.id,
            email: data.user.email,
            businessName: metadataName || "My Khata Business",
          },
        });

        return NextResponse.redirect(`${origin}${safeNext}`);
      }
    }
  }

  return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`);
}
