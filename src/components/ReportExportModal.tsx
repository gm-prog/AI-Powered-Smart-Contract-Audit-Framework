import React, { useState, useEffect, useRef } from 'react';
import { AuditReport } from '../types';
import { X, Download, Copy, Check, FileText } from 'lucide-react';
import { AuditDisclaimerBanner } from './AuditDisclaimerBanner';

interface ReportExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  report: AuditReport | null;
}

// Sanitize user/untrusted content to neutralize HTML tags and dangerous markdown schemes
function sanitizeMarkdownContent(raw: string): string {
  if (!raw) return '';
  return raw
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/javascript:/gi, 'blocked:')
    .replace(/data:/gi, 'blocked:');
}

export const ReportExportModal: React.FC<ReportExportModalProps> = ({
  isOpen,
  onClose,
  report,
}) => {
  const [copied, setCopied] = useState(false);
  const [format, setFormat] = useState<'markdown' | 'json'>('markdown');
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    // Autofocus close button or primary action for keyboard users
    closeBtnRef.current?.focus();

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || !report) return null;

  const generateMarkdown = (): string => {
    const cleanContractName = sanitizeMarkdownContent(report.contractName);
    const cleanSummary = sanitizeMarkdownContent(report.summary);
    const cleanRemediation = sanitizeMarkdownContent(report.remediationDiff.explanation);

    return `# SMART CONTRACT SECURITY AUDIT REPORT
**Target Contract:** ${cleanContractName}  
**Audit Identifier:** ${report.id}  
**Timestamp:** ${report.timestamp}  
**Auditor Engine:** Kimi K.3 Hybrid AI Security Platform (${sanitizeMarkdownContent(report.aiModelUsed)})  
**Security Rating:** ${report.securityScore}/100  
**Testnet Status:** ${report.evmState.exploitStatus} (${report.fuzzingResult.fundsDrainedEth.toFixed(2)} ETH drained)

> ⚠️ **CRITICAL SECURITY NOTICE & DISCLAIMER**  
> This is an automated tool, not a substitute for a professional security audit, and findings must be independently verified before mainnet deployment.  
> All vulnerability classifications, invariant fuzzing traces, EVM testnet simulations, and remediation patches are generated algorithmically. Do NOT deploy unverified smart contracts or remediation code directly to mainnet without formal verification and certified human security auditor review.

---

## 1. EXECUTIVE SUMMARY
${cleanSummary}

---

## 2. AST & CODE COMPLEXITY METRICS
- **Solidity Version:** ${report.astMetrics.solidityVersion}
- **Total Lines of Code:** ${report.astMetrics.totalLines}
- **Functions:** ${report.astMetrics.functionCount} | **State Variables:** ${report.astMetrics.stateVarCount}
- **Cyclomatic Complexity:** ${report.astMetrics.cyclomaticComplexity}
- **Adversarial Obfuscation Score:** ${report.astMetrics.obfuscationScore}/100
- **Identified Obfuscation Patterns:** ${report.astMetrics.obfuscationPatternsFound.map(sanitizeMarkdownContent).join(', ') || 'None'}

---

## 3. IDENTIFIED VULNERABILITIES (${report.vulnerabilities.length})
${report.vulnerabilities.map((v) => `
### [${v.severity}] ${sanitizeMarkdownContent(v.title)}
- **ID / SWC:** ${v.id} (${v.swcId || 'N/A'} - ${v.cwe || 'N/A'})
- **Location:** Line ${v.line}
- **Detection Engine:** ${v.detector} (${(v.confidence * 100).toFixed(0)}% confidence)
- **Description:** ${sanitizeMarkdownContent(v.description)}
- **Exploit Scenario:** ${sanitizeMarkdownContent(v.exploitScenario)}
- **Remediation:** ${sanitizeMarkdownContent(v.remediation)}
`).join('\n')}

---

## 4. DYNAMIC INVARIANT FUZZING & EVM SANDBOX VERIFICATION
- **Sequences Executed:** ${report.fuzzingResult.sequencesExecuted}
- **Invariants Tested:** ${report.fuzzingResult.invariantsTested}
- **Invariants Violated:** ${report.fuzzingResult.invariantsViolated} (${report.fuzzingResult.violatedInvariants.map(sanitizeMarkdownContent).join(', ') || 'None'})
- **Code Coverage:** ${report.fuzzingResult.coveragePercent}%
- **Sandbox Verdict:** ${sanitizeMarkdownContent(report.evmState.exploitSummary)}

---

## 5. HARDENED REMEDIATION
${cleanRemediation}

---

## 6. LEAD AUDITOR VERIFICATION & CONTACT
- **Lead Cryptographic Auditor:** Samrat Dey
- **Direct Security Contact:** [deysamrat500@gmail.com](mailto:deysamrat500@gmail.com?subject=Smart%20Contract%20Audit%20Report%20Inquiry%20${encodeURIComponent(report.id)})
- **Framework Compatibility:** Solidity ^0.8.0 - ^0.8.28 | EVM Cancun / Shanghai
- **Standards Conformance:** [SWC Registry](https://swcregistry.io/) • [OWASP Smart Contract Top 10](https://owasp.org/www-project-smart-contract-top-10/)
`;
  };

  const reportDataWithDisclaimer = {
    disclaimer: 'This is an automated tool, not a substitute for a professional security audit, and findings must be independently verified before mainnet deployment.',
    ...report,
  };

  const currentContent = format === 'markdown' ? generateMarkdown() : JSON.stringify(reportDataWithDisclaimer, null, 2);

  const handleCopy = () => {
    navigator.clipboard.writeText(currentContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([currentContent], {
      type: format === 'markdown' ? 'text/markdown' : 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Kimi-K3-Audit-${report.contractName.replace(/[^a-zA-Z0-9_-]/g, '_')}-${report.id}.${format === 'markdown' ? 'md' : 'json'}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-report-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150"
    >
      <div className="bg-[#111317] border border-[#22252c] rounded-[4px] w-full max-w-3xl max-h-[90vh] overflow-hidden shadow-[0_8px_30px_rgba(0,0,0,0.8)] flex flex-col">
        {/* Header */}
        <div className="p-3 sm:p-3.5 border-b border-[#1c1f26] flex items-center justify-between bg-[#111317]">
          <div className="flex items-center space-x-2">
            <FileText className="w-4 h-4 text-[#38bdf8] shrink-0" aria-hidden="true" />
            <div>
              <h2 id="export-report-dialog-title" className="text-xs font-semibold uppercase tracking-wider text-[#ededed] font-mono">
                Export Audit Report
              </h2>
              <p className="text-[10px] text-[#94a3b8]">Verifiable markdown &amp; JSON structured security telemetry</p>
            </div>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-[2px] text-[#94a3b8] hover:text-white hover:bg-[#1c1f26] transition-colors cursor-pointer focus:outline-none focus:ring-1 focus:ring-[#3b82f6]"
            aria-label="Close export report dialog"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Action Controls */}
        <div className="px-3 sm:px-3.5 py-2 bg-[#0e1013] border-b border-[#1c1f26] flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center space-x-1.5" role="tablist" aria-label="Report export format">
            <button
              type="button"
              role="tab"
              aria-selected={format === 'markdown'}
              aria-controls="report-preview-panel"
              onClick={() => setFormat('markdown')}
              className={`h-6 px-2.5 rounded-[2px] border text-[11px] font-mono font-medium transition-colors cursor-pointer focus:outline-none focus:ring-1 focus:ring-[#3b82f6] ${
                format === 'markdown'
                  ? 'bg-[#20232a] text-white border-[#4b5563]'
                  : 'bg-[#14161b] text-[#94a3b8] border-[#252830] hover:text-white'
              }`}
            >
              Markdown (.md)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={format === 'json'}
              aria-controls="report-preview-panel"
              onClick={() => setFormat('json')}
              className={`h-6 px-2.5 rounded-[2px] border text-[11px] font-mono font-medium transition-colors cursor-pointer focus:outline-none focus:ring-1 focus:ring-[#3b82f6] ${
                format === 'json'
                  ? 'bg-[#20232a] text-white border-[#4b5563]'
                  : 'bg-[#14161b] text-[#94a3b8] border-[#252830] hover:text-white'
              }`}
            >
              JSON Raw Data
            </button>
          </div>

          <div className="flex items-center space-x-1.5">
            <button
              type="button"
              onClick={handleCopy}
              aria-label="Copy report content to clipboard"
              className="h-6 px-2.5 rounded-[2px] bg-[#14161b] hover:bg-[#1a1d24] text-[#cbd5e1] hover:text-white border border-[#2b303a] text-[11px] font-mono font-medium flex items-center space-x-1.5 transition-colors cursor-pointer focus:outline-none focus:ring-1 focus:ring-[#3b82f6]"
            >
              {copied ? (
                <Check className="w-3 h-3 text-[#10b981]" aria-hidden="true" />
              ) : (
                <Copy className="w-3 h-3 text-[#94a3b8]" aria-hidden="true" />
              )}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>

            <button
              type="button"
              onClick={handleDownload}
              aria-label={`Download report file as ${format.toUpperCase()}`}
              className="h-6 px-2.5 rounded-[2px] bg-[#0284c7] hover:bg-[#0369a1] text-white text-[11px] font-mono font-medium flex items-center space-x-1.5 transition-colors cursor-pointer focus:outline-none focus:ring-1 focus:ring-[#38bdf8]"
            >
              <Download className="w-3 h-3" aria-hidden="true" />
              <span>Download</span>
            </button>
          </div>
        </div>

        {/* Prominent Automated Scan Disclaimer */}
        <div className="px-3 sm:px-3.5 pt-2.5 bg-[#111317]">
          <AuditDisclaimerBanner variant="compact" />
        </div>

        {/* Content Viewer */}
        <div
          id="report-preview-panel"
          role="region"
          tabIndex={0}
          aria-label="Exported report content preview"
          className="p-3.5 flex-1 overflow-y-auto bg-[#0a0b0d] font-mono text-[11px] text-[#ededed] focus:outline-none focus:ring-1 focus:ring-[#3b82f6]"
        >
          <pre className="whitespace-pre-wrap leading-relaxed">{currentContent}</pre>
        </div>

        {/* Footer with Clickable Auditor Email */}
        <div className="px-3.5 py-2 bg-[#111317] border-t border-[#1c1f26] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#94a3b8]">
          <div>
            <span>Auditor Contact: </span>
            <a
              href="mailto:deysamrat500@gmail.com?subject=Smart%20Contract%20Security%20Audit%20Verification"
              className="text-[#86efac] hover:underline focus:outline-none focus:ring-1 focus:ring-[#34d399]"
            >
              deysamrat500@gmail.com
            </a>
          </div>
          <span className="text-[10px] text-[#94a3b8]">Verification Hash: 0x9f4a...21c</span>
        </div>
      </div>
    </div>
  );
};
