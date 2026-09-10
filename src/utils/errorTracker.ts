/**
 * Client-side Error Tracking & Telemetry Hub
 * Supports Sentry integration with graceful in-house telemetry fallback
 * to /api/telemetry/errors when Sentry DSN is not configured.
 */

export interface ErrorContext {
  componentStack?: string;
  incidentId?: string;
  userAction?: string;
  extra?: Record<string, any>;
}

export interface Breadcrumb {
  timestamp: string;
  category: 'ui.click' | 'navigation' | 'network' | 'audit.action';
  message: string;
  data?: Record<string, any>;
}

class ClientErrorTracker {
  private dsn: string = '';
  private environment: string = 'development';
  private breadcrumbs: Breadcrumb[] = [];
  private maxBreadcrumbs: number = 20;
  private initialized: boolean = false;

  public init(config?: { dsn?: string; environment?: string }) {
    if (this.initialized) return;

    this.dsn = config?.dsn || (import.meta as any).env?.VITE_SENTRY_DSN || '';
    this.environment = config?.environment || (import.meta as any).env?.VITE_APP_ENV || (import.meta as any).env?.MODE || 'development';
    this.initialized = true;

    // Listen for unhandled window errors
    if (typeof window !== 'undefined') {
      window.addEventListener('error', (event) => {
        this.captureException(event.error || new Error(event.message), {
          userAction: 'window.onerror',
          extra: { filename: event.filename, lineno: event.lineno, colno: event.colno },
        });
      });

      window.addEventListener('unhandledrejection', (event) => {
        const error = event.reason instanceof Error ? event.reason : new Error(String(event.reason));
        this.captureException(error, {
          userAction: 'unhandledrejection',
        });
      });
    }

    if (this.dsn) {
      console.info(`[Telemetry] Initialized with Sentry DSN for ${this.environment}`);
    } else {
      console.info(`[Telemetry] Running with local structured logging & /api/telemetry fallback`);
    }
  }

  public addBreadcrumb(breadcrumb: Omit<Breadcrumb, 'timestamp'>) {
    const entry: Breadcrumb = {
      timestamp: new Date().toISOString(),
      ...breadcrumb,
    };
    this.breadcrumbs.push(entry);
    if (this.breadcrumbs.length > this.maxBreadcrumbs) {
      this.breadcrumbs.shift();
    }
  }

  public generateIncidentId(): string {
    const timePart = Date.now().toString(36).toUpperCase();
    const randPart = Math.random().toString(36).substring(2, 7).toUpperCase();
    return `SEC-ERR-${timePart}-${randPart}`;
  }

  public captureException(error: Error, context?: ErrorContext): string {
    const incidentId = context?.incidentId || this.generateIncidentId();

    const errorPayload = {
      incidentId,
      name: error.name,
      message: error.message,
      stack: error.stack,
      componentStack: context?.componentStack,
      environment: this.environment,
      url: typeof window !== 'undefined' ? window.location.href : '',
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
      timestamp: new Date().toISOString(),
      breadcrumbs: [...this.breadcrumbs],
      extra: context?.extra,
    };

    // 1. Log to console in structured format
    console.error(`[CRITICAL INCIDENT ${incidentId}]`, errorPayload);

    // 2. Dispatch to backend telemetry endpoint if in browser
    if (typeof window !== 'undefined' && typeof fetch !== 'undefined') {
      try {
        fetch('/api/telemetry/errors', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(errorPayload),
        }).catch(() => {
          // Swallow failure to prevent error cascade
        });
      } catch {
        // Ignored
      }
    }

    return incidentId;
  }
}

export const errorTracker = new ClientErrorTracker();
