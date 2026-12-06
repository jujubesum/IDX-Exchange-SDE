const SLOW_MS = 500;

function requestLogger(req, res, next) {
  // hrtime is a monotonic clock, so the measurement can't jump if the system clock
  // changes mid-request the way Date.now() can.
  const start = process.hrtime.bigint();

  // 'finish' fires after the response has been sent, so the time includes the
  // database queries and JSON serialization, not just the moment the route started.
  res.on('finish', () => {
    const ms = Number(process.hrtime.bigint() - start) / 1e6;
    const slow = ms > SLOW_MS ? ' SLOW' : '';
    // stdout.write does not add a newline the way console.log does, hence the \n.
    process.stdout.write(
      `${new Date().toISOString()} ${req.method} ${req.originalUrl} ${res.statusCode} ${ms.toFixed(1)}ms${slow}\n`
    );
  });

  next();
}

module.exports = requestLogger;