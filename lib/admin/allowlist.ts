/** Parses ADMIN_EMAILS (comma-separated) into normalized addresses. */
export function parseAdminEmails(value = process.env.ADMIN_EMAILS): string[] {
  return (value ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

/** True only for an address listed in ADMIN_EMAILS. An empty allowlist admits nobody. */
export function isAdminEmail(email: string | null | undefined, allowlist = parseAdminEmails()): boolean {
  if (!email) return false;
  return allowlist.includes(email.trim().toLowerCase());
}
