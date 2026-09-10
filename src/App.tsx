/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { ContractEditor } from './components/ContractEditor';
import { AuditPipelineVisualizer } from './components/AuditPipelineVisualizer';
import { VulnerabilitiesList } from './components/VulnerabilitiesList';
import { FuzzingAndEvmSandbox } from './components/FuzzingAndEvmSandbox';
import { RemediationDiffViewer } from './components/RemediationDiffViewer';
import { SecurityHardeningDashboard } from './components/SecurityHardeningDashboard';
import { BenchmarkMetricsModal } from './components/BenchmarkMetricsModal';
import { ReportExportModal } from './components/ReportExportModal';
import { AuditDisclaimerBanner } from './components/AuditDisclaimerBanner';
import { SAMPLE_CONTRACTS } from './data/sampleContracts';
import { AuditReport, SampleContract, ObfuscationConfig } from './types';
import { ShieldCheck, ShieldAlert, Sparkles, Terminal, Layers, GitCompare, RefreshCw, AlertTriangle, Mail, ExternalLink, Copy, Check, Shield } from 'lucide-react';

export default function App() {
  const [selectedSample, setSelectedSample] = useState<SampleContract>(SAMPLE_CONTRACTS[0]);
  const [contractCode, setContractCode] = useState<string>(SAMPLE_CONTRACTS[0].code);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [isObfuscating, setIsObfuscating] = useState<boolean>(false);
  const [activeResultsTab, setActiveResultsTab] = useState<'vulnerabilities' | 'sandbox' | 'remediation' | 'hardening'>('vulnerabilities');
  const [pipelineStage, setPipelineStage] = useState<'idle' | 'ast' | 'rules' | 'neural' | 'fuzzer' | 'evm' | 'complete'>('idle');

  const [auditReport, setAuditReport] = useState<AuditReport | null>(null);
  const [isBenchmarkOpen, setIsBenchmarkOpen] = useState<boolean>(false);
  const [isExportOpen, setIsExportOpen] = useState<boolean>(false);
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'info' | 'error' } | null>(null);
  const [emailCopied, setEmailCopied] = useState<boolean>(false);

  // Dynamic page title based on current audit status
  useEffect(() => {
    if (auditReport) {
      document.title = `Kimi K.3 Audit (${auditReport.securityScore}/100) | ${selectedSample.name}`;
    } else {
      document.title = `Kimi K.3 Smart Contract Audit Platform | Web3 Security & Invariant Fuzzing`;
    }
  }, [auditReport, selectedSample]);

  const copyAuditorEmail = () => {
    navigator.clipboard.writeText('deysamrat500@gmail.com');
    setEmailCopied(true);
    showNotification('Auditor email copied to clipboard: deysamrat500@gmail.com', 'success');
    setTimeout(() => setEmailCopied(false), 2500);
  };

  const showNotification = (message: string, type: 'success' | 'info' | 'error' = 'info') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3500);
  };

  const handleSelectSample = (sample: SampleContract) => {
    setSelectedSample(sample);
    setContractCode(sample.code);
    showNotification(`Loaded ${sample.name}`, 'info');
  };

  const handleApplyObfuscation = async (config: ObfuscationConfig) => {
    setIsObfuscating(true);
    try {
      const res = await fetch('/api/obfuscate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: contractCode, config }),
      });
      const data = await res.json();
      if (data.obfuscatedCode) {
        setContractCode(data.obfuscatedCode);
        showNotification('Adversarial obfuscation injected! Now test Kimi K.3 detection.', 'success');
      }
    } catch (err: any) {
      showNotification('Failed to apply obfuscation', 'error');
    } finally {
      setIsObfuscating(false);
    }
  };

  const executeAudit = async (codeToAudit?: string) => {
    const targetCode = codeToAudit || contractCode;
    setIsRunning(true);

    // Simulate animated step-by-step progress for the user to observe the 5 hybrid pipeline stages
    setPipelineStage('ast');
    await new Promise(r => setTimeout(r, 280));
    setPipelineStage('rules');
    await new Promise(r => setTimeout(r, 280));
    setPipelineStage('neural');

    try {
      const res = await fetch('/api/audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: targetCode,
          contractName: selectedSample.name,
        }),
      });

      setPipelineStage('fuzzer');
      await new Promise(r => setTimeout(r, 320));
      setPipelineStage('evm');
      await new Promise(r => setTimeout(r, 300));

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || `Audit request failed with status ${res.status}`);
      }

      const report: AuditReport = await res.json();
      setAuditReport(report);
      setPipelineStage('complete');
      showNotification(`Audit completed in ${report.durationMs}ms with score ${report.securityScore}/100`, 'success');
    } catch (err: any) {
      setPipelineStage('idle');
      showNotification(err.message || 'Audit execution failed', 'error');
    } finally {
      setIsRunning(false);
    }
  };

  // Run initial audit on mount
  useEffect(() => {
    executeAudit(SAMPLE_CONTRACTS[0].code);
  }, []);

  const handleTestPatchedCode = (patched: string) => {
    setContractCode(patched);
    executeAudit(patched);
    showNotification('Testing Kimi K.3 remediated patch in the audit pipeline...', 'info');
  };

  return (
    <div className="min-h-screen bg-[#0a0b0d] text-[#ededed] flex flex-col font-sans selection:bg-[#2563eb]/30 selection:text-white">
      {/* Accessible Skip Link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#2563eb] focus:text-white focus:font-mono focus:text-xs focus:rounded-[3px] focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-white"
      >
        Skip to main content
      </a>

      {/* Platform Header */}
      <Header
        isRunning={isRunning}
        onRunAudit={() => executeAudit()}
        onOpenBenchmarks={() => setIsBenchmarkOpen(true)}
        onExportReport={() => setIsExportOpen(true)}
        onOpenSecurityHardening={() => setActiveResultsTab('hardening')}
        securityScore={auditReport ? auditReport.securityScore : null}
        aiModelUsed={auditReport ? auditReport.aiModelUsed : 'Kimi K.3 Hybrid Engine'}
      />

      {/* Main Container */}
      <main id="main-content" tabIndex={-1} className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-5 focus:outline-none">
        {/* Pipeline Visualizer Banner */}
        <AuditPipelineVisualizer
          currentStage={pipelineStage}
          astMetrics={auditReport ? auditReport.astMetrics : null}
          ruleCount={auditReport ? auditReport.vulnerabilities.filter(v => v.detector === 'static-ast').length : 0}
          neuralCount={auditReport ? auditReport.vulnerabilities.filter(v => v.detector === 'neural-classifier').length : 0}
          invariantsTested={auditReport ? auditReport.fuzzingResult.invariantsTested : 0}
          exploitConfirmed={auditReport ? auditReport.fuzzingResult.exploitFeasible : false}
        />

        {/* Dynamic Responsive Workspace */}
        {activeResultsTab === 'hardening' ? (
          <div className="space-y-3 animate-in fade-in duration-200">
            {/* View Switcher Pill */}
            <div className="bg-[#111317] border border-[#22252c] p-2 rounded-[4px] flex flex-wrap items-center justify-between gap-2 shadow-[0_1px_2px_rgba(0,0,0,0.4)]">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveResultsTab('vulnerabilities')}
                  className="h-7 px-3 rounded-[2px] text-xs font-mono font-medium text-[#cbd5e1] hover:text-white bg-[#1a1d24] hover:bg-[#22252e] border border-[#2b2f3a] cursor-pointer flex items-center gap-1.5 transition-colors focus:outline-none focus:ring-2 focus:ring-[#3b82f6]"
                >
                  ← Back to Findings
                </button>
                <span className="h-7 px-2.5 rounded-[2px] text-xs font-mono bg-[#0f281b] text-[#86efac] border border-[#166534] flex items-center space-x-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#22c55e] shrink-0" aria-hidden="true" />
                  <span>20-Point Security Hardening &amp; Red-Team Matrix</span>
                </span>
              </div>
            </div>

            <AuditDisclaimerBanner />

            <SecurityHardeningDashboard />
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* Left Column: Code Ingestion, Target Suite, and Obfuscator */}
            <div className="lg:col-span-6 h-full w-full max-w-full">
              <ContractEditor
                code={contractCode}
                onChangeCode={setContractCode}
                selectedSampleId={selectedSample.id}
                onSelectSample={handleSelectSample}
                onApplyObfuscation={handleApplyObfuscation}
                vulnerabilities={auditReport ? auditReport.vulnerabilities : []}
                isObfuscating={isObfuscating}
              />
            </div>

            {/* Right Column: Multi-tab Results & EVM Simulation */}
            <div className="lg:col-span-6 space-y-3 w-full max-w-full">
              {/* Results Navigation Tabs with WAI-ARIA pattern and keyboard arrows */}
              <div
                role="tablist"
                aria-label="Audit results analysis and testing views"
                className="bg-[#111317] border border-[#22252c] p-1 rounded-[4px] flex items-center justify-between overflow-x-auto max-w-full shadow-[0_1px_2px_rgba(0,0,0,0.4)]"
              >
                <div className="flex items-center space-x-1 shrink-0">
                  <button
                    id="tab-vulnerabilities"
                    role="tab"
                    type="button"
                    aria-selected={activeResultsTab === 'vulnerabilities'}
                    aria-controls="results-panel-vulnerabilities"
                    tabIndex={activeResultsTab === 'vulnerabilities' ? 0 : -1}
                    onClick={() => setActiveResultsTab('vulnerabilities')}
                    onKeyDown={(e) => {
                      if (e.key === 'ArrowRight') {
                        e.preventDefault();
                        setActiveResultsTab('sandbox');
                        document.getElementById('tab-sandbox')?.focus();
                      } else if (e.key === 'ArrowLeft') {
                        e.preventDefault();
                        setActiveResultsTab('hardening');
                        document.getElementById('tab-hardening')?.focus();
                      }
                    }}
                    className={`h-7 px-2.5 rounded-[2px] text-xs font-mono font-medium flex items-center space-x-1.5 transition-colors cursor-pointer whitespace-nowrap focus:outline-none focus:ring-1 focus:ring-[#3b82f6] ${
                      activeResultsTab === 'vulnerabilities'
                        ? 'bg-[#20232a] text-white border border-[#4b5563]'
                        : 'text-[#94a3b8] hover:text-white'
                    }`}
                  >
                    <ShieldAlert className="w-3.5 h-3.5 text-[#fca5a5] shrink-0" aria-hidden="true" />
                    <span>Flaws ({auditReport ? auditReport.vulnerabilities.length : 0})</span>
                  </button>

                  <button
                    id="tab-sandbox"
                    role="tab"
                    type="button"
                    aria-selected={activeResultsTab === 'sandbox'}
                    aria-controls="results-panel-sandbox"
                    tabIndex={activeResultsTab === 'sandbox' ? 0 : -1}
                    onClick={() => setActiveResultsTab('sandbox')}
                    onKeyDown={(e) => {
                      if (e.key === 'ArrowRight') {
                        e.preventDefault();
                        setActiveResultsTab('remediation');
                        document.getElementById('tab-remediation')?.focus();
                      } else if (e.key === 'ArrowLeft') {
                        e.preventDefault();
                        setActiveResultsTab('vulnerabilities');
                        document.getElementById('tab-vulnerabilities')?.focus();
                      }
                    }}
                    className={`h-7 px-2.5 rounded-[2px] text-xs font-mono font-medium flex items-center space-x-1.5 transition-colors cursor-pointer whitespace-nowrap focus:outline-none focus:ring-1 focus:ring-[#3b82f6] ${
                      activeResultsTab === 'sandbox'
                        ? 'bg-[#20232a] text-white border border-[#4b5563]'
                        : 'text-[#94a3b8] hover:text-white'
                    }`}
                  >
                    <Terminal className="w-3.5 h-3.5 text-[#38bdf8] shrink-0" aria-hidden="true" />
                    <span>Fuzzer &amp; EVM</span>
                    {auditReport?.fuzzingResult.exploitFeasible && (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#ef4444]" aria-hidden="true" />
                    )}
                  </button>

                  <button
                    id="tab-remediation"
                    role="tab"
                    type="button"
                    aria-selected={activeResultsTab === 'remediation'}
                    aria-controls="results-panel-remediation"
                    tabIndex={activeResultsTab === 'remediation' ? 0 : -1}
                    onClick={() => setActiveResultsTab('remediation')}
                    onKeyDown={(e) => {
                      if (e.key === 'ArrowRight') {
                        e.preventDefault();
                        setActiveResultsTab('hardening');
                        document.getElementById('tab-hardening')?.focus();
                      } else if (e.key === 'ArrowLeft') {
                        e.preventDefault();
                        setActiveResultsTab('sandbox');
                        document.getElementById('tab-sandbox')?.focus();
                      }
                    }}
                    className={`h-7 px-2.5 rounded-[2px] text-xs font-mono font-medium flex items-center space-x-1.5 transition-colors cursor-pointer whitespace-nowrap focus:outline-none focus:ring-1 focus:ring-[#3b82f6] ${
                      activeResultsTab === 'remediation'
                        ? 'bg-[#20232a] text-white border border-[#4b5563]'
                        : 'text-[#94a3b8] hover:text-white'
                    }`}
                  >
                    <GitCompare className="w-3.5 h-3.5 text-[#86efac] shrink-0" aria-hidden="true" />
                    <span>Remediation</span>
                  </button>

                  <button
                    id="tab-hardening"
                    role="tab"
                    type="button"
                    aria-selected={(activeResultsTab as string) === 'hardening'}
                    aria-controls="results-panel-hardening"
                    tabIndex={(activeResultsTab as string) === 'hardening' ? 0 : -1}
                    onClick={() => setActiveResultsTab('hardening')}
                    onKeyDown={(e) => {
                      if (e.key === 'ArrowRight') {
                        e.preventDefault();
                        setActiveResultsTab('vulnerabilities');
                        document.getElementById('tab-vulnerabilities')?.focus();
                      } else if (e.key === 'ArrowLeft') {
                        e.preventDefault();
                        setActiveResultsTab('remediation');
                        document.getElementById('tab-remediation')?.focus();
                      }
                    }}
                    className={`h-7 px-2.5 rounded-[2px] text-xs font-mono font-medium flex items-center space-x-1.5 transition-colors cursor-pointer whitespace-nowrap focus:outline-none focus:ring-1 focus:ring-[#3b82f6] ${
                      (activeResultsTab as string) === 'hardening'
                        ? 'bg-[#0f281b] text-[#86efac] border border-[#166534]'
                        : 'text-[#94a3b8] hover:text-white'
                    }`}
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-[#86efac] shrink-0" aria-hidden="true" />
                    <span>20 Attacks</span>
                  </button>
                </div>

                {auditReport && (
                  <div className="hidden sm:flex items-center space-x-2 text-[11px] font-mono pr-2 shrink-0">
                    <span className="text-[#94a3b8]">Score:</span>
                    <span className={`font-bold ${
                      auditReport.securityScore >= 80 ? 'text-[#86efac]' : auditReport.securityScore >= 50 ? 'text-[#fde047]' : 'text-[#fca5a5]'
                    }`}>
                      {auditReport.securityScore}/100
                    </span>
                  </div>
                )}
              </div>

              {/* Results Content Body */}
              {auditReport ? (
                <div className="space-y-3">
                  {/* Clear prominent disclaimer wherever scan results are shown */}
                  <AuditDisclaimerBanner />

                  {activeResultsTab === 'vulnerabilities' && (
                    <div id="results-panel-vulnerabilities" role="tabpanel" aria-labelledby="tab-vulnerabilities">
                      <VulnerabilitiesList vulnerabilities={auditReport.vulnerabilities} />
                    </div>
                  )}

                  {activeResultsTab === 'sandbox' && (
                    <div id="results-panel-sandbox" role="tabpanel" aria-labelledby="tab-sandbox">
                      <FuzzingAndEvmSandbox
                        fuzzingResult={auditReport.fuzzingResult}
                        evmState={auditReport.evmState}
                      />
                    </div>
                  )}

                  {activeResultsTab === 'remediation' && (
                    <div id="results-panel-remediation" role="tabpanel" aria-labelledby="tab-remediation">
                      <RemediationDiffViewer
                        originalCode={auditReport.remediationDiff.original}
                        patchedCode={auditReport.remediationDiff.patched}
                        explanation={auditReport.remediationDiff.explanation}
                        onTestPatchedCode={handleTestPatchedCode}
                      />
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-10 text-center bg-[#111317] rounded-[4px] border border-[#22252c] text-[#94a3b8]">
                  <RefreshCw className="w-6 h-6 animate-spin text-[#38bdf8] mx-auto mb-2" aria-hidden="true" />
                  <p className="text-xs font-medium text-[#ededed]">Initializing Hybrid Engine</p>
                  <p className="text-[11px] text-[#94a3b8] mt-0.5">Parsing AST and spinning up Ganache EVM Sandbox...</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Global Auditor Footer & Standards Verification */}
        <footer className="mt-10 pt-5 border-t border-[#1c1f26] text-xs text-[#94a3b8]">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-5">
            {/* Column 1: Lead Auditor & Direct Contact */}
            <div className="space-y-1.5">
              <div className="flex items-center space-x-2 text-[#ededed] font-medium text-xs font-mono uppercase tracking-wider">
                <Mail className="w-3.5 h-3.5 text-[#86efac]" aria-hidden="true" />
                <span>Lead Auditor &amp; Security Contact</span>
              </div>
              <p className="text-[11px] text-[#94a3b8] leading-relaxed">
                Direct security inquiries, smart contract review requests, and zero-day disclosures:
              </p>
              <div className="flex items-center space-x-1.5 pt-0.5">
                <a
                  id="footer-email-link"
                  href="mailto:deysamrat500@gmail.com?subject=Smart%20Contract%20Audit%20Inquiry%20-%20Kimi%20K.3"
                  className="h-7 px-2.5 rounded-[2px] bg-[#0f281b] hover:bg-[#153e28] text-[#86efac] border border-[#166534] font-mono text-[11px] flex items-center space-x-1.5 transition-colors cursor-pointer focus:outline-none focus:ring-1 focus:ring-[#34d399]"
                >
                  <Mail className="w-3 h-3" aria-hidden="true" />
                  <span>deysamrat500@gmail.com</span>
                </a>
                <button
                  id="footer-copy-email-btn"
                  type="button"
                  onClick={copyAuditorEmail}
                  className="h-7 w-7 rounded-[2px] bg-[#14161b] hover:bg-[#1a1d24] text-[#cbd5e1] hover:text-white border border-[#252830] flex items-center justify-center transition-colors cursor-pointer focus:outline-none focus:ring-1 focus:ring-[#3b82f6]"
                  title="Copy email to clipboard"
                  aria-label="Copy auditor email address"
                >
                  {emailCopied ? <Check className="w-3 h-3 text-[#10b981]" aria-hidden="true" /> : <Copy className="w-3 h-3 text-[#94a3b8]" aria-hidden="true" />}
                </button>
              </div>
            </div>

            {/* Column 2: External Verified Standards */}
            <div className="space-y-1.5">
              <div className="flex items-center space-x-2 text-[#ededed] font-medium text-xs font-mono uppercase tracking-wider">
                <Shield className="w-3.5 h-3.5 text-[#38bdf8]" aria-hidden="true" />
                <span>Formal Security Standards</span>
              </div>
              <ul className="space-y-0.5 text-[11px] font-mono">
                <li>
                  <a
                    href="https://swcregistry.io/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#38bdf8] hover:underline inline-flex items-center gap-1 focus:outline-none focus:ring-1 focus:ring-[#38bdf8]"
                  >
                    SWC Registry (Weakness Catalog)
                    <ExternalLink className="w-2.5 h-2.5" aria-hidden="true" />
                  </a>
                </li>
                <li>
                  <a
                    href="https://owasp.org/www-project-smart-contract-top-10/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#38bdf8] hover:underline inline-flex items-center gap-1 focus:outline-none focus:ring-1 focus:ring-[#38bdf8]"
                  >
                    OWASP Smart Contract Top 10
                    <ExternalLink className="w-2.5 h-2.5" aria-hidden="true" />
                  </a>
                </li>
                <li>
                  <a
                    href="https://docs.openzeppelin.com/contracts/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#38bdf8] hover:underline inline-flex items-center gap-1 focus:outline-none focus:ring-1 focus:ring-[#38bdf8]"
                  >
                    OpenZeppelin Security Guidelines
                    <ExternalLink className="w-2.5 h-2.5" aria-hidden="true" />
                  </a>
                </li>
                <li>
                  <a
                    href="https://book.getfoundry.sh/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#38bdf8] hover:underline inline-flex items-center gap-1 focus:outline-none focus:ring-1 focus:ring-[#38bdf8]"
                  >
                    Foundry Invariant Fuzzing Book
                    <ExternalLink className="w-2.5 h-2.5" aria-hidden="true" />
                  </a>
                </li>
              </ul>
            </div>

            {/* Column 3: Platform Architecture & Verification */}
            <div className="space-y-1.5">
              <div className="flex items-center space-x-2 text-[#ededed] font-medium text-xs font-mono uppercase tracking-wider">
                <Terminal className="w-3.5 h-3.5 text-[#a5b4fc]" aria-hidden="true" />
                <span>Engine Specifications</span>
              </div>
              <div className="text-[11px] text-[#94a3b8] space-y-0.5 font-mono">
                <div>• Parser: <span className="text-[#ededed]">@solidity-parser/parser v0.8.28</span></div>
                <div>• EVM Sandbox: <span className="text-[#38bdf8]">Ganache v7.9 (In-Memory)</span></div>
                <div>• Formal Pentest: <span className="text-[#86efac]">20 Hardened Attack Vectors</span></div>
                <div>• Spec: <span className="text-[#ededed]">EVM Cancun / Shanghai</span></div>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-[#1c1f26] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] font-mono text-[#94a3b8]">
            <div>
              &copy; 2026 Kimi K.3 Automated Smart Contract Security Platform • Formal verification algorithms active.
            </div>
            <div className="flex items-center space-x-3">
              <a
                href="https://docs.soliditylang.org/"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-white transition-colors focus:outline-none focus:underline"
              >
                Solidity Docs ↗
              </a>
              <span aria-hidden="true">·</span>
              <a
                href="https://sepolia.etherscan.io/"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-white transition-colors focus:outline-none focus:underline"
              >
                Sepolia Explorer ↗
              </a>
            </div>
          </div>
        </footer>
      </main>

      {/* Floating Notification Toast */}
      {notification && (
        <div className="fixed bottom-4 right-4 z-50 animate-in fade-in slide-in-from-bottom-2 duration-150">
          <div className={`px-3 py-2 rounded-[3px] border shadow-lg text-xs font-mono flex items-center space-x-2 ${
            notification.type === 'success'
              ? 'bg-[#0a1811] border-[#1b3d2b] text-[#34d399]'
              : notification.type === 'error'
              ? 'bg-[#1c0d10] border-[#4d1f25] text-[#f87171]'
              : 'bg-[#111317] border-[#252830] text-[#c5c8d0]'
          }`}>
            <Sparkles className="w-3 h-3 shrink-0 text-[#38bdf8]" />
            <span>{notification.message}</span>
          </div>
        </div>
      )}

      {/* Benchmarks & Red-Team Modal */}
      <BenchmarkMetricsModal
        isOpen={isBenchmarkOpen}
        onClose={() => setIsBenchmarkOpen(false)}
      />

      {/* Export Report Modal */}
      <ReportExportModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        report={auditReport}
      />
    </div>
  );
}
