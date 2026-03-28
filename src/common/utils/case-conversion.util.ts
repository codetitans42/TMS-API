type Primitive = string | number | boolean | null | undefined;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Object.prototype.toString.call(value) === "[object Object]";
}

export function toCamelCaseKey(value: string): string {
  return value.replace(/_([a-z])/g, (_, letter: string) => letter.toUpperCase());
}

export function toSnakeCaseKey(value: string): string {
  return value.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
}

export function camelCaseDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => camelCaseDeep(item)) as T;
  }

  if (value instanceof Date) {
    return value;
  }

  if (isPlainObject(value)) {
    return Object.entries(value).reduce<Record<string, unknown>>((accumulator, [key, current]) => {
      accumulator[toCamelCaseKey(key)] = camelCaseDeep(current);
      return accumulator;
    }, {}) as T;
  }

  return value;
}

export function snakeCaseDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => snakeCaseDeep(item)) as T;
  }

  if (value instanceof Date) {
    return value.toISOString() as T;
  }

  if (isPlainObject(value)) {
    return Object.entries(value).reduce<Record<string, unknown>>((accumulator, [key, current]) => {
      accumulator[toSnakeCaseKey(key)] = snakeCaseDeep(current);
      return accumulator;
    }, {}) as T;
  }

  return value as Primitive as T;
}
