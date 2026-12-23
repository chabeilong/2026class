type LogLevel = 'info' | 'warn' | 'error';

function writeLog(level: LogLevel, scope: string, message: string, detail?: unknown): void {
  const timestamp = new Date().toISOString();
  const prefix = `[${timestamp}] [${level.toUpperCase()}] [${scope}] ${message}`;
  if (detail === undefined) {
    if (level === 'error') {
      console.error(prefix);
    } else if (level === 'warn') {
      console.warn(prefix);
    } else {
      console.log(prefix);
    }
    return;
  }
  if (level === 'error') {
    console.error(prefix, detail);
  } else if (level === 'warn') {
    console.warn(prefix, detail);
  } else {
    console.log(prefix, detail);
  }
}

export const logger = {
  info: (scope: string, message: string, detail?: unknown): void =>
    writeLog('info', scope, message, detail),
  warn: (scope: string, message: string, detail?: unknown): void =>
    writeLog('warn', scope, message, detail),
  error: (scope: string, message: string, detail?: unknown): void =>
    writeLog('error', scope, message, detail),
};
