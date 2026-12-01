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
