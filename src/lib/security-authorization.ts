export function hasActiveRole(
  profileStatus: string | null | undefined,
  roles: readonly string[],
  allowedRoles: readonly string[],
): boolean {
  if (profileStatus !== "active") return false;
  const allowed = new Set(allowedRoles);
  return roles.some((role) => allowed.has(role));
}

export function onlyAllowedFields(
  value: Record<string, unknown>,
  allowedFields: readonly string[],
): Record<string, unknown> {
  const allowed = new Set(allowedFields);
  if (Object.keys(value).some((key) => !allowed.has(key))) {
    throw new Error("Unsupported fields");
  }
  return Object.fromEntries(Object.entries(value).filter(([key]) => allowed.has(key)));
}

export function selectAllowedFields(
  value: Record<string, unknown>,
  allowedFields: readonly string[],
): Record<string, unknown> {
  const allowed = new Set(allowedFields);
  return Object.fromEntries(Object.entries(value).filter(([key]) => allowed.has(key)));
}

export function filterRowsByIds<T>(
  rows: readonly T[] | null | undefined,
  idField: keyof T,
  allowedIds: ReadonlySet<string>,
): T[] {
  return (rows ?? []).filter((row) => {
    const id = row[idField];
    return typeof id === "string" && allowedIds.has(id);
  });
}

export function filterPublishedRows<T extends { id: string; published: boolean }>(
  rows: readonly T[] | null | undefined,
): T[] {
  return (rows ?? []).filter((row) => row.published === true);
}

export function safeJsonLd(value: unknown): string {
  return (JSON.stringify(value) ?? "null").replace(/</g, "\\u003c");
}