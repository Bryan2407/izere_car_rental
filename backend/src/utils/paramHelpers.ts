// ============================================================
// Parameter Helpers
// Express 5 types req.params values as string | string[].
// These helpers safely cast them to string.
// ============================================================

export const param = (value: string | string[]): string =>
  Array.isArray(value) ? value[0] : value;
