export function normalizeEnumValue(value?: string | null): string | undefined {
  if (!value) {
    return undefined;
  }

  return value.trim().replace(/[\s-]+/g, "_").toUpperCase();
}

export function formatEnumLabel(value?: string | null): string | undefined {
  if (!value) {
    return undefined;
  }

  return value
    .toLowerCase()
    .split("_")
    .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1))
    .join(" ");
}

export function toDateValue(value?: string | Date | null): Date | undefined {
  if (!value) {
    return undefined;
  }

  if (value instanceof Date) {
    return value;
  }

  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed;
}

export function toStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter(Boolean);
}
