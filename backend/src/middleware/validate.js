export function validate(schema, target = 'body') {
  return (req, res, next) => {
    const parsed = schema.safeParse(req[target]);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.flatten() });
    }
    req[target] = parsed.data;
    return next();
  };
}
