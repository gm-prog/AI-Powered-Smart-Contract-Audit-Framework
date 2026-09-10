import React, { Component, ReactNode, ErrorInfo } from 'react';
import { errorTracker } from '../utils/errorTracker';
import { AlertTriangle, RefreshCw, Copy, Check, Mail, ShieldAlert } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: (error: Error, incidentId: string, reset: () => void) => ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  incidentId: string | null;
  copied: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public props: Readonly<ErrorBoundaryProps>;
  public state: ErrorBoundaryState = {
    hasError: false,
    error: null,
    incidentId: null,
    copied: false,
  };

  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.props = props;
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    const incidentId = errorTracker.generateIncidentId();
    return { hasError: true, error, incidentId };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    const incidentId = this.state.incidentId || errorTracker.generateIncidentId();
    errorTracker.captureException(error, {
      componentStack: errorInfo.componentStack || undefined,
      incidentId,
    });
  }

  handleCopyIncidentId = () => {
    if (!this.state.incidentId) return;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(this.state.incidentId).catch(() => {});
      }
    } catch {
      // Safe fallback when clipboard permissions are restricted in iframe
    }
    this.setState({ copied: true });
    setTimeout(() => this.setState({ copied: false }), 2000);
  };

  handleReset = () => {
    this.setState({ hasError: false, error: null, incidentId: null });
  };

  handleHardReload = () => {
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  render() {
    if (this.state.hasError && this.state.error) {
      if (this.props.fallback && this.state.incidentId) {
        return this.props.fallback(this.state.error, this.state.incidentId, this.handleReset);
      }

      return (
        <div
          role="alert"
          aria-live="assertive"
          className="min-h-screen bg-[#0a0b0d] text-[#ededed] flex items-center justify-center p-4 font-sans selection:bg-[#2563eb]/30"
        >
          <div className="bg-[#111317] border border-[#2b2f3a] rounded-[6px] p-6 max-w-xl w-full shadow-2xl space-y-4">
            {/* Header with Incident Badge */}
            <div className="flex items-start justify-between gap-4 pb-3 border-b border-[#1c1f26]">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 rounded-[4px] bg-[#2d1216] border border-[#7f1d1d] text-[#fca5a5]">
                  <ShieldAlert className="w-5 h-5 text-[#ef4444]" aria-hidden="true" />
                </div>
                <div>
                  <h1 className="text-sm font-semibold text-white tracking-wide">
                    Application Runtime Fault Isolated
                  </h1>
                  <p className="text-xs text-[#94a3b8]">
                    Security boundary contained component failure to prevent state corruption.
                  </p>
                </div>
              </div>
            </div>

            {/* Incident Correlation ID Box */}
            <div className="bg-[#14161b] border border-[#22252c] rounded-[4px] p-3 flex items-center justify-between gap-2">
              <div className="space-y-0.5">
                <div className="text-[10px] font-mono uppercase tracking-wider text-[#94a3b8]">
                  Incident Reference ID
                </div>
                <div className="font-mono text-xs font-semibold text-[#38bdf8] select-all">
                  {this.state.incidentId}
                </div>
              </div>
              <button
                type="button"
                onClick={this.handleCopyIncidentId}
                aria-label="Copy incident reference ID to clipboard"
                className="h-7 px-2.5 rounded-[3px] bg-[#1c1f26] hover:bg-[#282d37] text-[#cbd5e1] hover:text-white border border-[#383d47] font-mono text-[11px] flex items-center space-x-1.5 transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#3b82f6]"
              >
                {this.state.copied ? (
                  <>
                    <Check className="w-3 h-3 text-[#22c55e]" aria-hidden="true" />
                    <span className="text-[#86efac]">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3 text-[#94a3b8]" aria-hidden="true" />
                    <span>Copy ID</span>
                  </>
                )}
              </button>
            </div>

            {/* Error Message Details */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-mono text-[#94a3b8]">Error Signature:</div>
              <pre className="bg-[#0a0b0d] p-3 rounded-[3px] border border-[#22252c] text-xs font-mono text-[#fca5a5] overflow-x-auto whitespace-pre-wrap leading-relaxed max-h-36">
                {this.state.error.message || 'Unknown runtime exception encountered.'}
              </pre>
            </div>

            {/* Action Bar */}
            <div className="pt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[#1c1f26]">
              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={this.handleReset}
                  className="h-8 px-3 rounded-[3px] text-xs font-medium text-white bg-[#2563eb] hover:bg-[#1d4ed8] cursor-pointer flex items-center space-x-1.5 transition-colors focus:outline-none focus:ring-2 focus:ring-[#3b82f6]"
                >
                  <RefreshCw className="w-3 h-3" aria-hidden="true" />
                  <span>Attempt Recovery</span>
                </button>
                <button
                  type="button"
                  onClick={this.handleHardReload}
                  className="h-8 px-3 rounded-[3px] text-xs font-medium text-[#cbd5e1] hover:text-white bg-[#1a1d24] hover:bg-[#22252e] border border-[#2b2f3a] cursor-pointer transition-colors focus:outline-none focus:ring-2 focus:ring-[#3b82f6]"
                >
                  Hard Reload
                </button>
              </div>

              <a
                href={`mailto:deysamrat500@gmail.com?subject=Incident%20Report%20${this.state.incidentId}&body=Incident%20ID:%20${this.state.incidentId}%0AError:%20${encodeURIComponent(this.state.error.message)}%0AURL:%20${encodeURIComponent(typeof window !== 'undefined' ? window.location.href : '')}`}
                className="h-8 px-2.5 rounded-[3px] text-xs font-mono text-[#86efac] bg-[#0f281b] hover:bg-[#153e28] border border-[#166534] flex items-center space-x-1.5 transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#22c55e]"
              >
                <Mail className="w-3 h-3" aria-hidden="true" />
                <span>Report Incident</span>
              </a>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
