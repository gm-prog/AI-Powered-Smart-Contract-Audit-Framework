/**
 * Application Configuration Management
 * Supports Development, Staging, Production, and Test environments.
 */

export type AppEnvironment = 'development' | 'staging' | 'production' | 'test';

export interface ServerConfig {
  env: AppEnvironment;
  isDev: boolean;
  isDevelopment: boolean;
  isStaging: boolean;
  isProd: boolean;
  isProduction: boolean;
  isTest: boolean;
  port: number;
  host: string;
  appUrl: string;
  allowedOrigins: string[];
  logLevel: 'debug' | 'info' | 'warn' | 'error';
  logFormat: 'json' | 'pretty';
  rateLimits: {
    windowMs: number;
    maxApiRequests: number;
    maxAuditRequests: number;
  };
  sentry: {
    dsn: string;
    environment: string;
    tracesSampleRate: number;
  };
  gemini: {
    apiKey: string;
    model: string;
  };
  version: string;
  commitSha: string;
}

function resolveEnvironment(): AppEnvironment {
  const envVar = (process.env.APP_ENV || process.env.NODE_ENV || 'development').toLowerCase();
  if (envVar.startsWith('prod')) return 'production';
  if (envVar.startsWith('stag')) return 'staging';
  if (envVar.startsWith('test')) return 'test';
  return 'development';
}

export type FrontendServingMode = 'vite' | 'static';

export function resolveFrontendServingMode(env: AppEnvironment): FrontendServingMode {
  return env === 'development' || env === 'test' ? 'vite' : 'static';
}

export function loadServerConfig(): ServerConfig {
  const env = resolveEnvironment();
  const isDev = env === 'development';
  const isStaging = env === 'staging';
  const isProd = env === 'production';
  const isTest = env === 'test';

  // Cloud Run / container dynamic port support (falls back to 3000)
  const port = parseInt(process.env.PORT || '3000', 10);
  const host = process.env.HOST || '0.0.0.0';
  const appUrl = process.env.APP_URL || `http://localhost:${port}`;

  // CORS Allowed Origins
  let allowedOrigins: string[] = [];
  if (process.env.ALLOWED_ORIGINS) {
    allowedOrigins = process.env.ALLOWED_ORIGINS.split(',').map(o => o.trim()).filter(Boolean);
  } else if (isDev || isTest) {
    allowedOrigins = ['*'];
  } else {
    // In staging & production, default to appUrl or same-origin
    allowedOrigins = [appUrl].filter(Boolean);
  }

  // Rate Limiting by environment (stricter in prod, relaxed in staging/dev)
  const rateLimits = {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '60000', 10),
    maxApiRequests: parseInt(
      process.env.MAX_API_REQUESTS || (isProd ? '80' : isStaging ? '150' : '500'),
      10
    ),
    maxAuditRequests: parseInt(
      process.env.MAX_AUDIT_REQUESTS || (isProd ? '25' : isStaging ? '50' : '200'),
      10
    ),
  };

  // Structured Logging Configuration
  const logLevel = (process.env.LOG_LEVEL || (isProd ? 'info' : 'debug')) as 'debug' | 'info' | 'warn' | 'error';
  const logFormat = (process.env.LOG_FORMAT || (isProd || isStaging ? 'json' : 'pretty')) as 'json' | 'pretty';

  // Sentry / Error Tracking
  const sentry = {
    dsn: process.env.SENTRY_DSN || process.env.VITE_SENTRY_DSN || '',
    environment: env,
    tracesSampleRate: parseFloat(process.env.SENTRY_TRACES_SAMPLE_RATE || (isProd ? '0.2' : '1.0')),
  };

  // Gemini AI Engine
  const gemini = {
    apiKey: process.env.GEMINI_API_KEY || '',
    model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
  };

  return {
    env,
    isDev,
    isDevelopment: isDev,
    isStaging,
    isProd,
    isProduction: isProd,
    isTest,
    port,
    host,
    appUrl,
    allowedOrigins,
    logLevel,
    logFormat,
    rateLimits,
    sentry,
    gemini,
    version: process.env.npm_package_version || '1.0.0',
    commitSha: process.env.GIT_COMMIT_SHA || process.env.K_REVISION || 'development-build',
  };
}

export const serverConfig = loadServerConfig();
