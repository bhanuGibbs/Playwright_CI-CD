function write(level, event, details = {}) {
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    event,
    ...details,
  };
  const output = level === 'error' ? console.error : console.log;
  output(JSON.stringify(entry));
}

function safeErrorMessage(error, secrets) {
  let message = error instanceof Error ? error.message : String(error);
  for (const secret of secrets) {
    if (secret) {
      message = message.replaceAll(secret, '[REDACTED]');
    }
  }
  return message;
}

module.exports = {
  info: (event, details) => write('info', event, details),
  error: (event, details) => write('error', event, details),
  safeErrorMessage,
};
