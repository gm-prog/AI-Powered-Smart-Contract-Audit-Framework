import React from 'react';
import { AlertTriangle, ShieldAlert } from 'lucide-react';

interface AuditDisclaimerBannerProps {
  className?: string;
  variant?: 'banner' | 'compact' | 'inline';
}

export const AuditDisclaimerBanner: React.FC<AuditDisclaimerBannerProps> = ({
  className = '',
  variant = 'banner',
}) => {
  if (variant === 'inline') {
    return (
      <div
        role="note"
        aria-label="Automated scan disclaimer"
        className={`flex items-center gap-1.5 text-[11px] font-mono text-[#fde047] bg-[#221808] border border-[#854d0e]/60 px-2.5 py-1.5 rounded-[3px] ${className}`}
      >
        <AlertTriangle className="w-3.5 h-3.5 text-[#f59e0b] shrink-0" aria-hidden="true" />
        <span>
          <strong>Automated Tool Disclaimer:</strong> Not a substitute for a professional security audit. Verify all findings before mainnet deployment.
        </span>
      </div>
    );
  }

  if (variant === 'compact') {
    return (
      <div
        role="note"
        aria-label="Automated scan disclaimer"
        className={`bg-[#1c1408] border border-[#b45309]/50 rounded-[4px] p-2.5 text-[11px] font-mono text-[#fef3c7] flex items-start gap-2.5 shadow-[0_1px_2px_rgba(0,0,0,0.3)] ${className}`}
      >
        <AlertTriangle className="w-4 h-4 text-[#f59e0b] shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-0.5">
          <span className="font-semibold uppercase tracking-wider text-[#fbbf24] text-[10px] block">
            Automated Audit Tool — Human Verification Required
          </span>
          <p className="text-[#fde68a] leading-relaxed">
            This is an automated tool, not a substitute for a professional security audit. All findings and remediation patches must be independently verified before mainnet deployment.
          </p>
        </div>
      </div>
    );
  }

  return (
    <aside
      role="note"
      aria-label="Automated security scan disclaimer"
      className={`bg-[#181105] border-2 border-[#d97706]/70 rounded-[4px] p-3 text-xs font-mono shadow-[0_2px_4px_rgba(0,0,0,0.4)] ${className}`}
    >
      <div className="flex items-start gap-3">
        <div className="p-1.5 rounded-[3px] bg-[#2d1b06] border border-[#b45309] shrink-0 mt-0.5">
          <AlertTriangle className="w-4 h-4 text-[#fbbf24]" aria-hidden="true" />
        </div>
        <div className="space-y-1.5 flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-1.5 py-0.5 rounded-[2px] text-[10px] font-bold uppercase tracking-wider bg-[#78350f] text-[#fef3c7] border border-[#d97706]">
              CRITICAL NOTICE
            </span>
            <span className="font-bold text-[#fde68a] text-xs">
              Automated Diagnostic Tool — Independent Audit Required
            </span>
          </div>
          <p className="text-[#fef08a] leading-relaxed text-[11px]">
            This is an <strong>automated diagnostic tool</strong>, not a substitute for a professional security audit.
            Findings, invariant test results, and remediation diffs are generated algorithmically and <strong>must be independently verified</strong> by qualified human security auditors before mainnet deployment.
          </p>
          <div className="pt-0.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-[#fde68a]/80">
            <span className="flex items-center gap-1">
              <ShieldAlert className="w-3 h-3 text-[#f59e0b]" aria-hidden="true" />
              Not a formal certification
            </span>
            <span className="flex items-center gap-1">
              • Do not deploy unverified patches
            </span>
            <span className="flex items-center gap-1">
              • Test on public testnets first
            </span>
          </div>
        </div>
      </div>
    </aside>
  );
};
