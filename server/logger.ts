/**
 * Enterprise Structured Logger
 * Emits JSON in production/staging and formatted console logs in development.
 * Automatically scrubs sensitive tokens, private keys, and API secrets.
 */

import { serverConfig } from './config';
import crypto from 'crypto';
import type { Request, Response, NextFunction } from 'express';

export type LogLevel = 'debug' | 'info' | 'warn' | 'error' | 'fatal';

const LOG_LEVEL_PRIORITY: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
  fatal: 50,
};

const SECRET_PATTERNS = [
  /(Bearer\s+)[A-Za-z0-9_\-\.]{15,}/gi,
  /(AIzaSy)[0-9A-Za-z_\-]{33}/gi,
  /(sk-[a-zA-Z0-9]{20,})/gi,
  /(0x[a-fA-F0-9]{64})/gi, // EVM Private Key
  /("?(?:password|secret|token|apiKey|api_key|privateKey)"?\s*[:=]\s*)"([^"]+)"/gi,
];

export function scrubSensitiveData(input: any): any {
  if (input === null || input === undefined) return input;

  if (typeof input === 'string') {
    return input
      .replace(/Bearer\s+[A-Za-z0-9_\-.]{10,}/gi, 'Bearer [REDACTED_SECRET]')
      .replace(/AIzaSy[0-9A-Za-z_-]{33}/gi, '[REDACTED_SECRET]')
      .replace(/sk-[a-zA-Z0-9]{20,}/gi, '[REDACTED_SECRET]')
      .replace(/0x[a-fA-F0-9]{64}/gi, '[REDACTED_SECRET]')
      .replace(/("?(?:password|secret|token|apiKey|api_key|privateKey)"?\s*[:=]\s*)("[^"]+"|[^,\s}]+)/gi, '$1"[REDACTED_SECRET]"');
  }

  if (Array.isArray(input)) {
    return input.map(scrubSensitiveData);
  }

  if (typeof input === 'object') {
    const scrubbed: Record<string, any> = {};
    for (const [key, value] of Object.entries(input)) {
      if (/password|secret|token|apikey|privatekey|authorization/i.test(key)) {
        scrubbed[key] = '[REDACTED_SECRET]';
      } else {
        scrubbed[key] = scrubSensitiveData(value);
      }
    }
    return scrubbed;
  }

  return input;
}

export interface LogContext {
  requestId?: string;
  userId?: string;
  service?: string;
  module?: string;
  durationMs?: number;
  statusCode?: number;
  ip?: string;
  method?: string;
  path?: string;
  [key: string]: any;
}

export interface StructuredLoggerOptions {
  baseContext?: LogContext;
  logLevel?: LogLevel;
  logFormat?: 'json' | 'pretty';
  destination?: (raw: string) => void;
}

export class StructuredLogger {
  private baseContext: LogContext;
  private currentLevelPriority: number;
  private logFormat: 'json' | 'pretty';
  private destination?: (raw: string) => void;

  constructor(options: StructuredLoggerOptions | LogContext = {}) {
    const isOptionsObj = 'baseContext' in options || 'logLevel' in options || 'logFormat' in options || 'destination' in options;
    const baseContext = isOptionsObj ? (options as StructuredLoggerOptions).baseContext || {} : (options as LogContext);
    const configuredLevel = isOptionsObj ? (options as StructuredLoggerOptions).logLevel : undefined;
    const configuredFormat = isOptionsObj ? (options as StructuredLoggerOptions).logFormat : undefined;
    this.destination = isOptionsObj ? (options as StructuredLoggerOptions).destination : undefined;

    this.baseContext = {
      service: 'kimi-audit-engine',
      env: serverConfig.env,
      version: serverConfig.version,
      ...baseContext,
    };
    this.currentLevelPriority = LOG_LEVEL_PRIORITY[configuredLevel || serverConfig.logLevel] || 20;
    this.logFormat = configuredFormat || serverConfig.logFormat;
  }

  public child(context: LogContext): StructuredLogger {
    return new StructuredLogger({
      baseContext: { ...this.baseContext, ...context },
      logLevel: Object.entries(LOG_LEVEL_PRIORITY).find(([, p]) => p === this.currentLevelPriority)?.[0] as LogLevel,
      logFormat: this.logFormat,
      destination: this.destination,
    });
  }

  private shouldLog(level: LogLevel): boolean {
    return LOG_LEVEL_PRIORITY[level] >= this.currentLevelPriority;
  }

  private write(level: LogLevel, formattedMessage: string) {
    if (this.destination) {
      this.destination(formattedMessage);
      return;
    }
    switch (level) {
      case 'debug':
        console.debug(formattedMessage);
        break;
      case 'info':
        console.info(formattedMessage);
        break;
      case 'warn':
        console.warn(formattedMessage);
        break;
      case 'error':
      case 'fatal':
        console.error(formattedMessage);
        break;
    }
  }

  private formatMessage(level: LogLevel, message: string, context?: LogContext, error?: Error): string {
    const timestamp = new Date().toISOString();
    const mergedContext = scrubSensitiveData({
      ...this.baseContext,
      ...context,
    });

    if (this.logFormat === 'json') {
      const logEntry: Record<string, any> = {
        timestamp,
        level,
        message: scrubSensitiveData(message),
        ...mergedContext,
      };

      if (error) {
        logEntry.error = {
          name: error.name,
          message: scrubSensitiveData(error.message),
          stack: error.stack ? scrubSensitiveData(error.stack) : undefined,
        };
      }

      return JSON.stringify(logEntry);
    }

    // Pretty console format for development
    const reqTag = mergedContext.requestId ? ` [req:${mergedContext.requestId.slice(0, 8)}]` : '';
    const modTag = mergedContext.module ? ` [${mergedContext.module}]` : '';
    const errDetails = error ? `\n  Error: ${error.message}${error.stack ? `\n  ${error.stack}` : ''}` : '';
    const contextDetails = context && Object.keys(context).length > 0
      ? ` ${JSON.stringify(mergedContext)}`
      : '';

    return `[${timestamp}] [${level.toUpperCase()}]${reqTag}${modTag} ${scrubSensitiveData(message)}${contextDetails}${errDetails}`;
  }

  public debug(message: string, context?: LogContext) {
    if (this.shouldLog('debug')) {
      this.write('debug', this.formatMessage('debug', message, context));
    }
  }

  public info(message: string, context?: LogContext) {
    if (this.shouldLog('info')) {
      this.write('info', this.formatMessage('info', message, context));
    }
  }

  public warn(message: string, context?: LogContext, error?: Error) {
    if (this.shouldLog('warn')) {
      this.write('warn', this.formatMessage('warn', message, context, error));
    }
  }

  public error(message: string, error?: Error, context?: LogContext) {
    if (this.shouldLog('error')) {
      this.write('error', this.formatMessage('error', message, context, error));
    }
  }

  public fatal(message: string, error?: Error, context?: LogContext) {
    if (this.shouldLog('fatal')) {
      this.write('fatal', this.formatMessage('fatal', message, context, error));
    }
  }
}

export const logger = new StructuredLogger();

// Express Request Logging Middleware with Correlation IDs (API routes only)
export function requestLoggerMiddleware(req: Request, res: Response, next: NextFunction) {
  // Only process and log API endpoints to avoid intercepting and logging Vite/client source files
  if (!req.path.startsWith('/api')) {
    return next();
  }

  const startTime = Date.now();
  const requestId = (req.headers['x-request-id'] as string) || `req_${crypto.randomUUID().slice(0, 12)}`;

  // Propagate correlation ID in response header
  res.setHeader('X-Request-ID', requestId);

  // Attach child logger to request object
  (req as any).log = logger.child({
    requestId,
    ip: req.ip || req.socket.remoteAddress,
    method: req.method,
    path: req.path,
  });

  res.on('finish', () => {
    const durationMs = Date.now() - startTime;
    const statusCode = res.statusCode;
    const isError = statusCode >= 400;

    const logPayload = {
      requestId,
      method: req.method,
      path: req.originalUrl || req.url,
      statusCode,
      durationMs,
      ip: req.ip || req.socket.remoteAddress,
      userAgent: req.headers['user-agent'] || 'unknown',
    };

    // Skip verbose logging for health probes in development when healthy
    if (req.path.startsWith('/api/health') && statusCode === 200 && serverConfig.isDev) {
      return;
    }

    if (isError) {
      logger.warn(`HTTP ${req.method} ${req.path} -> ${statusCode} (${durationMs}ms)`, logPayload);
    } else {
      logger.info(`HTTP ${req.method} ${req.path} -> ${statusCode} (${durationMs}ms)`, logPayload);
    }
  });

  next();
}
