import type { RequestHandler } from "express";
import type { ZodType } from "zod";

/**
 * Validates req.body / req.query / req.params with a zod schema.
 * Parsed (coerced, defaulted) values are stored on res.locals so controllers
 * get fully-typed data:  const q = res.locals.query as ListingSearchQuery;
 */
export function validate(schemas: { body?: ZodType; query?: ZodType; params?: ZodType }): RequestHandler {
  return (req, res, next) => {
    if (schemas.body) res.locals.body = schemas.body.parse(req.body);
    if (schemas.query) res.locals.query = schemas.query.parse(req.query);
    if (schemas.params) res.locals.params = schemas.params.parse(req.params);
    next();
  };
}
