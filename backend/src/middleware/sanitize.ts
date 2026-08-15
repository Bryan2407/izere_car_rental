// ============================================================
// MongoDB Injection Sanitizer — Express 5 compatible
//
// express-mongo-sanitize tries to mutate req.query which is
// read-only in Express 5. This middleware recursively strips
// keys that start with '$' or contain '.' from req.body and
// req.params (req.query is read-only so we leave it; inputs
// from query strings are validated by Zod before use anyway).
// ============================================================

import { Request, Response, NextFunction } from "express";

function stripDollarKeys(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(stripDollarKeys);
  }
  if (value !== null && typeof value === "object") {
    const clean: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      // Drop keys that start with '$' or contain '.'
      if (k.startsWith("$") || k.includes(".")) continue;
      clean[k] = stripDollarKeys(v);
    }
    return clean;
  }
  return value;
}

export const mongoSanitize = (
  req: Request,
  _res: Response,
  next: NextFunction,
): void => {
  if (req.body && typeof req.body === "object") {
    req.body = stripDollarKeys(req.body);
  }
  // req.params is writable — sanitize it too
  if (req.params && typeof req.params === "object") {
    for (const key of Object.keys(req.params)) {
      const val = req.params[key];
      if (typeof val === "string") {
        // Strip any $ from param values
        req.params[key] = val.replace(/\$/g, "");
      }
    }
  }
  next();
};
