// Where to go after Google sign-in. Passed in a short-lived cookie instead
// of a query on the OAuth redirect URL, so that URL stays exactly the one in
// Supabase's Redirect URLs allow list.
export const OAUTH_NEXT_COOKIE = "oauth_next";

// Only same-origin relative paths. "//host", "/\host" (browsers treat "\"
// as "/") and absolute URLs would otherwise redirect to another site.
export function safeRedirectPath(
  value: string | null | undefined,
  fallback = "/dashboard"
): string {
  if (
    !value ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.includes("\\") ||
    /[\u0000-\u001f]/.test(value)
  ) {
    return fallback;
  }
  return value;
}
