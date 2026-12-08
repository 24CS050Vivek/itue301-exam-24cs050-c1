// Global logger: [METHOD] [PATH] [STATUS] [RESPONSE-TIME ms]
// The status code is only final once the response finishes, so we log on 'finish'.
function requestLogger(req, res, next) {
  const start = process.hrtime.bigint();
  res.on('finish', () => {
    const ms = Number(process.hrtime.bigint() - start) / 1e6;
    console.log(`[${req.method}] [${req.originalUrl}] [${res.statusCode}] [${ms.toFixed(1)} ms]`);
  });
  next();
}

module.exports = requestLogger;
