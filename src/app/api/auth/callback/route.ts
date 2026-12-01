import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/db";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { OAUTH_NEXT_COOKIE, safeRedirectPath } from "@/lib/safe-redirect";

// Redirect and drop the one-time "where to go next" cookie
function redirectTo(url: string) {
  const response = NextResponse.redirect(url);
  response.cookies.set(OAUTH_NEXT_COOKIE, "", {
    path: "/api/auth/callback",
    maxAge: 0,
  });
  return response;
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const cookieStore = await cookies();
  // cookies() already URI-decodes values; decoding again would mangle
  // "%" escapes in the path and throw on a stray "%"
  const next = safeRedirectPath(
    searchParams.get("next") ?? cookieStore.get(OAUTH_NEXT_COOKIE)?.value
  );

  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error && data.user) {
      // Check if user exists in our database
      const existingUser = await prisma.user.findUnique({
        where: { email: data.user.email!.toLowerCase() },
      });

      if (!existingUser) {
        // New OAuth user - redirect to complete profile
        return redirectTo(
          `${origin}/complete-profile?email=${encodeURIComponent(data.user.email!.toLowerCase())}`
        );
      }

      // Existing user - redirect to dashboard
      return redirectTo(`${origin}${next}`);
    }
  }

  // OAuth error - redirect to login with error
  return redirectTo(`${origin}/login?error=auth_failed`);
}
