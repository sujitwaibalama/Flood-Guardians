const path = require('path');

function notFound(req, res, next) {
  if (req.path.startsWith('/api')) {
    return res.status(404).json({ success: false, message: 'API endpoint not found' });
  }
  return res.status(404).sendFile(path.join(__dirname, '..', '..', 'public', '404.html'), (err) => {
    if (err) return next();
  });
}

function errorHandler(err, req, res, next) {
  console.error(err);

  if (err.name === 'ValidationError' || err.status === 400) {
    return res.status(400).json({
      success: false,
      message: err.message || 'Validation failed',
      errors: err.errors || undefined,
    });
  }

  if (err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({ success: false, message: 'Duplicate entry' });
  }

  const status = err.status || 500;
  return res.status(status).json({
    success: false,
    message: status === 500 ? 'Internal server error' : err.message,
  });
}

module.exports = { notFound, errorHandler };
