import React, { useState } from 'react';
import { Shield, Cpu, Activity, BarChart2, Download, RefreshCw, Terminal, Play, Menu, X, Mail } from 'lucide-react';

interface HeaderProps {
  isRunning: boolean;
  onRunAudit: () => void;
  onOpenBenchmarks: () => void;
  onExportReport: () => void;
  onOpenSecurityHardening?: () => void;
  securityScore: number | null;
  aiModelUsed: string;
}

export const Header: React.FC<HeaderProps> = ({
  isRunning,
  onRunAudit,
  onOpenBenchmarks,
  onExportReport,
  onOpenSecurityHardening,
  securityScore,
  aiModelUsed,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleMobileAction = (action: () => void) => {
    action();
    setMobileMenuOpen(false);
  };

  return (
    <header className="bg-[#0e1013] border-b border-[#20232a] text-[#ededed] sticky top-0 z-40 shadow-[0_1px_2px_rgba(0,0,0,0.4)]">
      <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
        {/* Brand & Identity */}
        <div className="flex items-center space-x-3.5 min-w-0">
          <div className="w-7 h-7 rounded-[4px] bg-[#1a1d24] border border-[#2b2f3a] flex items-center justify-center text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] shrink-0">
            <span className="font-mono font-semibold text-[11px] tracking-tight text-white">K3</span>
          </div>
          <div className="flex items-center space-x-2.5 min-w-0">
            <span className="font-semibold text-sm tracking-tight text-white">Kimi K.3</span>
            <span className="h-3.5 w-[1px] bg-[#282c35]" aria-hidden="true" />
            <span className="font-mono text-[10px] text-[#94a3b8] uppercase tracking-wider hidden sm:inline-block">
              Adversarial EVM Fuzzer
            </span>
          </div>
        </div>

        {/* Desktop Instrument Telemetry */}
        <div className="hidden lg:flex items-center space-x-2 text-xs">
          <div className="h-7 px-2.5 rounded-[3px] bg-[#14161b] border border-[#22252c] flex items-center space-x-2 text-[#cbd5e1]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#10b981]" aria-hidden="true" />
            <span className="text-[11px] font-mono">Sandbox: Ganache v7.9</span>
          </div>

          <div className="h-7 px-2.5 rounded-[3px] bg-[#14161b] border border-[#22252c] flex items-center space-x-2 text-[#cbd5e1]">
            <Cpu className="w-3 h-3 text-[#94a3b8]" aria-hidden="true" />
            <span className="text-[11px] font-mono text-[#ededed] truncate max-w-[150px]">
              {aiModelUsed.includes('Gemini') ? 'Gemini 3.8 Flash' : 'Kimi AST Flow'}
            </span>
          </div>

          {securityScore !== null && (
            <div
              className={`h-7 px-2.5 rounded-[3px] border flex items-center space-x-1.5 font-mono text-[11px] font-medium ${
                securityScore >= 80
                  ? 'bg-[#0f281b] border-[#166534] text-[#86efac]'
                  : securityScore >= 50
                  ? 'bg-[#241a0d] border-[#78350f] text-[#fde047]'
                  : 'bg-[#291215] border-[#7f1d1d] text-[#fca5a5]'
              }`}
              aria-label={`Contract security score: ${securityScore} out of 100`}
            >
              <span>Score:</span>
              <span className="font-semibold">{securityScore}/100</span>
            </div>
          )}
        </div>

        {/* Desktop Actions */}
        <div className="hidden md:flex items-center space-x-2 shrink-0">
          {onOpenSecurityHardening && (
            <button
              id="security-hardening-btn"
              type="button"
              onClick={onOpenSecurityHardening}
              className="h-8 px-3 rounded-[3px] bg-[#14161b] hover:bg-[#1a1d24] text-[#cbd5e1] hover:text-white border border-[#252830] hover:border-[#333742] text-xs font-medium flex items-center space-x-1.5 transition-colors cursor-pointer shadow-[inset_0_1px_0_rgba(255,255,255,0.03)] focus:outline-none focus:ring-1 focus:ring-[#3b82f6]"
            >
              <Shield className="w-3.5 h-3.5 text-[#94a3b8]" aria-hidden="true" />
              <span>Hardening Matrix</span>
            </button>
          )}

          <button
            id="benchmarks-modal-btn"
            type="button"
            onClick={onOpenBenchmarks}
            className="h-8 px-3 rounded-[3px] bg-[#14161b] hover:bg-[#1a1d24] text-[#cbd5e1] hover:text-white border border-[#252830] hover:border-[#333742] text-xs font-medium flex items-center space-x-1.5 transition-colors cursor-pointer shadow-[inset_0_1px_0_rgba(255,255,255,0.03)] focus:outline-none focus:ring-1 focus:ring-[#3b82f6]"
          >
            <BarChart2 className="w-3.5 h-3.5 text-[#94a3b8]" aria-hidden="true" />
            <span>Benchmarks</span>
          </button>

          <button
            id="export-report-btn"
            type="button"
            onClick={onExportReport}
            className="h-8 px-3 rounded-[3px] bg-[#14161b] hover:bg-[#1a1d24] text-[#cbd5e1] hover:text-white border border-[#252830] hover:border-[#333742] text-xs font-medium flex items-center space-x-1.5 transition-colors cursor-pointer shadow-[inset_0_1px_0_rgba(255,255,255,0.03)] focus:outline-none focus:ring-1 focus:ring-[#3b82f6]"
          >
            <Download className="w-3.5 h-3.5 text-[#94a3b8]" aria-hidden="true" />
            <span>Export</span>
          </button>

          <a
            id="header-auditor-email-btn"
            href="mailto:deysamrat500@gmail.com?subject=Smart%20Contract%20Audit%20Inquiry"
            className="h-8 px-3 rounded-[3px] bg-[#14161b] hover:bg-[#1a1d24] text-[#cbd5e1] hover:text-white border border-[#252830] hover:border-[#333742] text-xs font-medium flex items-center space-x-1.5 transition-colors cursor-pointer shadow-[inset_0_1px_0_rgba(255,255,255,0.03)] focus:outline-none focus:ring-1 focus:ring-[#3b82f6]"
            aria-label="Contact lead auditor Samrat Dey via email"
            title="Lead Auditor (deysamrat500@gmail.com)"
          >
            <Mail className="w-3.5 h-3.5 text-[#94a3b8]" aria-hidden="true" />
            <span className="hidden xl:inline">Contact</span>
          </a>

          {/* Primary Action Button (Linear style) */}
          <button
            id="run-audit-btn"
            type="button"
            onClick={onRunAudit}
            disabled={isRunning}
            aria-busy={isRunning}
            aria-label={isRunning ? 'Audit in progress' : 'Execute comprehensive smart contract audit'}
            className={`h-8 px-3.5 rounded-[3px] text-xs font-medium flex items-center space-x-2 transition-all cursor-pointer shadow-[0_1px_2px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.12)] active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-[#60a5fa] ${
              isRunning
                ? 'bg-[#1a1d24] text-[#94a3b8] border border-[#2b2f3a] cursor-not-allowed'
                : 'bg-[#2563eb] hover:bg-[#1d4ed8] text-white border border-[#3b82f6]'
            }`}
          >
            {isRunning ? (
              <>
                <RefreshCw className="w-3 h-3 animate-spin text-[#cbd5e1]" aria-hidden="true" />
                <span>Running Pipeline...</span>
              </>
            ) : (
              <>
                <Play className="w-3 h-3 fill-current" aria-hidden="true" />
                <span>Run Audit</span>
                <span className="kbd-tag ml-1 bg-[#1d4ed8] border-[#3b82f6] text-white" aria-hidden="true">⌘↵</span>
              </>
            )}
          </button>
        </div>

        {/* Mobile Actions */}
        <div className="flex md:hidden items-center space-x-2">
          <button
            id="mobile-run-audit-btn"
            type="button"
            onClick={onRunAudit}
            disabled={isRunning}
            aria-busy={isRunning}
            aria-label={isRunning ? 'Auditing contract' : 'Run contract security audit'}
            className="h-8 px-3 rounded-[3px] bg-[#2563eb] hover:bg-[#1d4ed8] text-white border border-[#3b82f6] text-xs font-medium flex items-center space-x-1.5 shadow-[0_1px_2px_rgba(0,0,0,0.4)] focus:outline-none focus:ring-1 focus:ring-white"
          >
            {isRunning ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
            )}
            <span>{isRunning ? 'Auditing' : 'Run'}</span>
          </button>

          <button
            id="mobile-menu-toggle-btn"
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="h-8 w-8 rounded-[3px] bg-[#14161b] text-[#cbd5e1] hover:text-white border border-[#252830] flex items-center justify-center cursor-pointer focus:outline-none focus:ring-1 focus:ring-[#3b82f6]"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-navigation-drawer"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" aria-hidden="true" /> : <Menu className="w-4 h-4" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div id="mobile-navigation-drawer" className="md:hidden border-t border-[#20232a] bg-[#0e1013] p-4 space-y-3">
          <div className="flex items-center justify-between text-xs font-mono text-[#cbd5e1] pb-2 border-b border-[#20232a]">
            <span>Model: {aiModelUsed.includes('Gemini') ? 'Gemini 3.8 Flash' : 'Kimi AST Flow'}</span>
            {securityScore !== null && <span className="font-semibold text-white">Score: {securityScore}/100</span>}
          </div>

          <div className="space-y-1.5">
            {onOpenSecurityHardening && (
              <button
                type="button"
                onClick={() => handleMobileAction(onOpenSecurityHardening)}
                className="w-full h-10 px-3 rounded-[3px] bg-[#14161b] text-left text-xs font-medium text-[#ededed] border border-[#252830] flex items-center space-x-2 focus:outline-none focus:ring-1 focus:ring-[#3b82f6]"
              >
                <Shield className="w-4 h-4 text-[#94a3b8]" aria-hidden="true" />
                <span>20-Point Security Hardening</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => handleMobileAction(onOpenBenchmarks)}
              className="w-full h-10 px-3 rounded-[3px] bg-[#14161b] text-left text-xs font-medium text-[#ededed] border border-[#252830] flex items-center space-x-2 focus:outline-none focus:ring-1 focus:ring-[#3b82f6]"
            >
              <BarChart2 className="w-4 h-4 text-[#94a3b8]" aria-hidden="true" />
              <span>Red-Team Benchmarks</span>
            </button>
            <button
              type="button"
              onClick={() => handleMobileAction(onExportReport)}
              className="w-full h-10 px-3 rounded-[3px] bg-[#14161b] text-left text-xs font-medium text-[#ededed] border border-[#252830] flex items-center space-x-2 focus:outline-none focus:ring-1 focus:ring-[#3b82f6]"
            >
              <Download className="w-4 h-4 text-[#94a3b8]" aria-hidden="true" />
              <span>Export Audit Report</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
