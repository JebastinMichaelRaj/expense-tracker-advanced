// Central error handler: every error thrown in a controller ends up here,
// so the client always receives the same shape: { success: false, message }.
const errorHandler = (err, req, res, next) => {
  if (process.env.NODE_ENV !== 'test') console.error(err.stack || err);

  // Mongoose validation (e.g. title missing, bad category)
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ success: false, message: messages.join(', ') });
  }

  // Bad id / bad value format (e.g. /transactions/not-an-id)
  if (err.name === 'CastError') {
    return res.status(400).json({ success: false, message: `Invalid value for "${err.path}"` });
  }

  // Duplicate email (unique index)
  if (err.code === 11000) {
    return res.status(409).json({ success: false, message: 'Email is already registered' });
  }

  // Malformed JSON body
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ success: false, message: 'Request body is not valid JSON' });
  }

  if (err.message === 'Not allowed by CORS') {
    return res.status(403).json({ success: false, message: 'This origin is not allowed to use the API' });
  }

  const status = err.statusCode || 500;
  res.status(status).json({
    success: false,
    // Don't leak internal details of unexpected errors in production
    message: status === 500 && process.env.NODE_ENV === 'production' ? 'Server error' : err.message || 'Server error',
  });
};

module.exports = errorHandler;
