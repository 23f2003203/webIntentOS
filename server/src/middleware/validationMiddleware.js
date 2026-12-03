const { sendError } = require('../utils/apiResponse');

function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const formatted = result.error.errors.map((e) => ({
        path: e.path.join('.'),
        message: e.message,
      }));
      return sendError(res, formatted[0]?.message || 'Validation failed', 400, formatted);
    }
    req.body = result.data;
    next();
  };
}

module.exports = { validateBody };
