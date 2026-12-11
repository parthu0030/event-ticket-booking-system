// Validates request parts with Zod schemas, e.g. validate({ body: schema, query: schema }).
// Parsed (trimmed, coerced) values are exposed on req.validated; Express 5 makes
// req.query read-only, so the originals are left untouched. A ZodError is passed
// to the centralized error handler, which responds with 400.
export function validate(schemas) {
  return (req, res, next) => {
    req.validated = {};

    for (const [part, schema] of Object.entries(schemas)) {
      req.validated[part] = schema.parse(req[part] ?? {});
    }

    next();
  };
}
