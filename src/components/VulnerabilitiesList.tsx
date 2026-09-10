import React, { useState } from 'react';
import { Vulnerability, Severity } from '../types';
import { ShieldAlert, AlertTriangle, Info, ChevronDown, ChevronRight, Zap, Cpu, Terminal, Copy, Check, ShieldCheck } from 'lucide-react';
import { AuditDisclaimerBanner } from './AuditDisclaimerBanner';

interface VulnerabilitiesListProps {
  vulnerabilities: Vulnerability[];
}

export const VulnerabilitiesList: React.FC<VulnerabilitiesListProps> = ({ vulnerabilities }) => {
  const [selectedSeverity, setSelectedSeverity] = useState<string>('ALL');
  const [selectedDetector, setSelectedDetector] = useState<string>('ALL');
  const [expandedId, setExpandedId] = useState<string | null>(vulnerabilities[0]?.id || null);
  const [copiedPocId, setCopiedPocId] = useState<string | null>(null);

  const severityCounts: Record<Severity, number> = {
    CRITICAL: 0,
    HIGH: 0,
    MEDIUM: 0,
    LOW: 0,
    GAS: 0,
    INFO: 0,
  };

  vulnerabilities.forEach(v => {
    if (severityCounts[v.severity] !== undefined) {
      severityCounts[v.severity]++;
    }
  });

  const filtered = vulnerabilities.filter(v => {
    if (selectedSeverity !== 'ALL' && v.severity !== selectedSeverity) return false;
    if (selectedDetector !== 'ALL' && v.detector !== selectedDetector) return false;
    return true;
  });

  const handleCopyPoc = (id: string, poc: string) => {
    navigator.clipboard.writeText(poc);
    setCopiedPocId(id);
    setTimeout(() => setCopiedPocId(null), 2000);
  };

  const getSeverityBadge = (sev: Severity) => {
    switch (sev) {
      case 'CRITICAL':
        return 'bg-[#2d1216] text-[#fca5a5] border-[#991b1b]';
      case 'HIGH':
        return 'bg-[#2a170d] text-[#fdba74] border-[#9a3412]';
      case 'MEDIUM':
        return 'bg-[#271d0e] text-[#fde047] border-[#854d0e]';
      case 'LOW':
        return 'bg-[#131d2e] text-[#93c5fd] border-[#1e40af]';
      default:
        return 'bg-[#191d24] text-[#cbd5e1] border-[#334155]';
    }
  };

  const getDetectorBadge = (det: Vulnerability['detector']) => {
    switch (det) {
      case 'neural-classifier':
        return { label: 'Neural Classifier', icon: Cpu, color: 'text-[#d8b4fe] bg-[#22152e] border-[#581c87]' };
      case 'static-ast':
        return { label: 'AST Static Lexer', icon: ShieldAlert, color: 'text-[#7dd3fc] bg-[#111f2d] border-[#0369a1]' };
      case 'property-fuzzer':
        return { label: 'Property Fuzzer', icon: Zap, color: 'text-[#fde047] bg-[#241a0d] border-[#854d0e]' };
      case 'evm-exploit':
        return { label: 'EVM Sandbox Replay', icon: Terminal, color: 'text-[#6ee7b7] bg-[#0f2118] border-[#065f46]' };
    }
  };

  return (
    <div className="bg-[#111317] rounded-[4px] border border-[#22252c] p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.04)]">
      {/* Header & Filter Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#1c1f26]">
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#ededed] font-mono">
              Identified Security Findings
            </h2>
            <span className="px-1.5 py-0.5 rounded-[2px] text-[10px] font-mono bg-[#2d1216] text-[#fca5a5] border border-[#991b1b] font-bold" aria-label={`${vulnerabilities.length} vulnerabilities detected`}>
              {vulnerabilities.length} Found
            </span>
          </div>
          <p className="text-[11px] text-[#94a3b8] mt-0.5">
            Classified by severity, SWC/CWE taxonomy, and hybrid detection vector
          </p>
        </div>

        {/* Severity Filter Chips */}
        <div className="flex flex-wrap items-center gap-1 text-xs" role="group" aria-label="Filter vulnerabilities by severity">
          <button
            onClick={() => setSelectedSeverity('ALL')}
            aria-pressed={selectedSeverity === 'ALL'}
            className={`h-6 px-2.5 rounded-[2px] text-[11px] font-mono font-medium border transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#3b82f6] ${
              selectedSeverity === 'ALL'
                ? 'bg-[#20232a] border-[#4b5563] text-white ring-1 ring-[#4b5563]'
                : 'bg-[#14161b] border-[#2b303a] text-[#94a3b8] hover:text-white'
            }`}
          >
            All ({vulnerabilities.length})
          </button>
          {(['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'] as Severity[]).map((sev) => {
            const count = severityCounts[sev];
            if (count === 0 && selectedSeverity !== sev) return null;
            return (
              <button
                key={sev}
                onClick={() => setSelectedSeverity(sev)}
                aria-pressed={selectedSeverity === sev}
                className={`h-6 px-2.5 rounded-[2px] text-[11px] font-mono font-medium border transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#3b82f6] ${
                  selectedSeverity === sev
                    ? `${getSeverityBadge(sev)} ring-1 ring-white/20 font-bold`
                    : 'bg-[#14161b] border-[#2b303a] text-[#94a3b8] hover:text-white'
                }`}
              >
                {sev} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Prominent Automated Scan Disclaimer */}
      <div className="mt-3">
        <AuditDisclaimerBanner variant="compact" />
      </div>

      {/* Vulnerability Items List */}
      <div className="mt-3 space-y-2" role="region" aria-label="Vulnerabilities list">
        {filtered.length === 0 ? (
          <div className="p-8 text-center bg-[#0e1013] rounded-[3px] border border-[#1c1e24] text-[#94a3b8]">
            <ShieldCheck className="w-8 h-8 text-[#10b981] mx-auto mb-2 opacity-90" aria-hidden="true" />
            <p className="text-xs font-medium text-[#c5c8d0]">No findings match active filter</p>
            <p className="text-[11px] text-[#94a3b8] mt-1">Switch filter criteria or select an adversarial test suite contract.</p>
          </div>
        ) : (
          filtered.map((v) => {
            const isExpanded = expandedId === v.id;
            const detInfo = getDetectorBadge(v.detector);
            const DetIcon = detInfo.icon;
            const contentId = `vuln-details-${v.id}`;
            const headerId = `vuln-header-${v.id}`;

            return (
              <div
                key={v.id}
                className={`rounded-[3px] border transition-colors overflow-hidden ${
                  isExpanded ? 'bg-[#14161b] border-[#3b4252] shadow-[0_2px_6px_rgba(0,0,0,0.5)]' : 'bg-[#0e1013] border-[#222731] hover:border-[#383e4d]'
                }`}
              >
                {/* Header Row - Interactive Accordion Trigger */}
                <button
                  type="button"
                  id={headerId}
                  onClick={() => setExpandedId(isExpanded ? null : v.id)}
                  aria-expanded={isExpanded}
                  aria-controls={contentId}
                  className="w-full text-left p-3 flex items-center justify-between gap-3 cursor-pointer select-none focus:outline-none focus:ring-2 focus:ring-inset focus:ring-[#3b82f6]"
                >
                  <div className="flex items-center space-x-2.5 min-w-0">
                    <span className={`px-2 py-0.5 rounded-[2px] text-[10px] font-mono font-bold uppercase tracking-wide border ${getSeverityBadge(v.severity)}`}>
                      {v.severity}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-[#ededed] truncate flex items-center gap-1.5">
                        <span>{v.title}</span>
                        {v.swcId && (
                          <span className="text-[10px] font-mono px-1.5 py-0.2 rounded-[2px] bg-[#1a1d24] text-[#cbd5e1] border border-[#374151]">
                            {v.swcId}
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-[#94a3b8] font-mono flex items-center space-x-2 mt-0.5">
                        <span>Line {v.line}</span>
                        <span aria-hidden="true">·</span>
                        <span className="flex items-center space-x-1">
                          <DetIcon className="w-2.5 h-2.5 text-[#94a3b8]" aria-hidden="true" />
                          <span>{detInfo.label}</span>
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#34d399] font-medium">{(v.confidence * 100).toFixed(0)}% Confidence</span>
                      </div>
                    </div>
                  </div>

                  <div className="shrink-0 text-[#94a3b8]">
                    {isExpanded ? (
                      <ChevronDown className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <ChevronRight className="w-4 h-4" aria-hidden="true" />
                    )}
                    <span className="sr-only">{isExpanded ? 'Collapse details' : 'Expand details'}</span>
                  </div>
                </button>

                {/* Expanded Details Body */}
                {isExpanded && (
                  <div
                    id={contentId}
                    role="region"
                    aria-labelledby={headerId}
                    className="p-3 pt-0 border-t border-[#1c1f26] space-y-3 text-xs text-[#c5c8d0]"
                  >
                    {/* Code snippet if available */}
                    {v.snippet && (
                      <div className="mt-2.5">
                        <div className="text-[10px] font-mono text-[#94a3b8] mb-1 flex items-center justify-between">
                          <span>Vulnerable Snippet (Line {v.line}):</span>
                        </div>
                        <pre
                          tabIndex={0}
                          aria-label={`Vulnerable source code snippet from line ${v.line}`}
                          className="p-2.5 rounded-[2px] bg-[#0a0b0d] border border-[#2b303a] font-mono text-[11px] text-[#fca5a5] overflow-x-auto leading-relaxed focus:outline-none focus:ring-1 focus:ring-[#3b82f6]"
                        >
                          {v.snippet}
                        </pre>
                      </div>
                    )}

                    {/* Technical Description */}
                    <div>
                      <h3 className="label-caps text-[#cbd5e1] mb-1 text-[11px] font-semibold">
                        Technical Vulnerability Analysis
                      </h3>
                      <p className="leading-relaxed bg-[#0e1013] p-2.5 rounded-[2px] border border-[#222731] text-[11px] text-[#ededed]">
                        {v.description}
                      </p>
                    </div>

                    {/* Adversarial Exploit Scenario */}
                    {v.exploitScenario && (
                      <div>
                        <h3 className="label-caps text-[#fde047] flex items-center gap-1.5 mb-1 text-[11px] font-semibold">
                          <AlertTriangle className="w-3 h-3 text-[#f59e0b]" aria-hidden="true" />
                          <span>Adversarial Exploit Scenario</span>
                        </h3>
                        <p className="leading-relaxed bg-[#19140e] p-2.5 rounded-[2px] border border-[#452b14] text-[#fef08a] text-[11px]">
                          {v.exploitScenario}
                        </p>
                      </div>
                    )}

                    {/* PoC Snippet */}
                    {v.pocSnippet && (
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <h3 className="label-caps text-[#a5b4fc] flex items-center gap-1.5 text-[11px] font-semibold">
                            <Terminal className="w-3 h-3" aria-hidden="true" />
                            <span>Proof-of-Concept Exploit (Foundry Test)</span>
                          </h3>
                          <button
                            type="button"
                            onClick={() => handleCopyPoc(v.id, v.pocSnippet!)}
                            aria-label={`Copy Proof of Concept exploit code for ${v.title}`}
                            className="text-[10px] font-mono text-[#94a3b8] hover:text-white flex items-center space-x-1 cursor-pointer focus:outline-none focus:underline"
                          >
                            {copiedPocId === v.id ? (
                              <Check className="w-3 h-3 text-[#10b981]" aria-hidden="true" />
                            ) : (
                              <Copy className="w-3 h-3" aria-hidden="true" />
                            )}
                            <span>{copiedPocId === v.id ? 'Copied to Clipboard' : 'Copy PoC'}</span>
                          </button>
                        </div>
                        <pre
                          tabIndex={0}
                          aria-label={`Foundry Proof of Concept test for ${v.title}`}
                          className="p-2.5 rounded-[2px] bg-[#0a0b0d] border border-[#2b303a] font-mono text-[11px] text-[#c7d2fe] overflow-x-auto leading-relaxed focus:outline-none focus:ring-1 focus:ring-[#3b82f6]"
                        >
                          {v.pocSnippet}
                        </pre>
                      </div>
                    )}

                    {/* Remediation */}
                    <div>
                      <h3 className="label-caps text-[#6ee7b7] mb-1 text-[11px] font-semibold">
                        Formal Remediation Guidance
                      </h3>
                      <div className="p-2.5 rounded-[2px] bg-[#0c1611] border border-[#164e33] text-[#a7f3d0] text-[11px] leading-relaxed">
                        {v.remediation}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
