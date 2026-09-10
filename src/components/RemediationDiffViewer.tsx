import React, { useState, useRef } from 'react';
import { GitCompare, Copy, Check, ShieldCheck, Play, ArrowDown, ArrowUp } from 'lucide-react';
import { AuditDisclaimerBanner } from './AuditDisclaimerBanner';

interface RemediationDiffViewerProps {
  originalCode: string;
  patchedCode: string;
  explanation: string;
  onTestPatchedCode: (code: string) => void;
}

export const RemediationDiffViewer: React.FC<RemediationDiffViewerProps> = ({
  originalCode,
  patchedCode,
  explanation,
  onTestPatchedCode,
}) => {
  const [copied, setCopied] = useState(false);
  const [viewMode, setViewMode] = useState<'side-by-side' | 'patched-only'>('side-by-side');
  const [highlightedChangeIdx, setHighlightedChangeIdx] = useState<number | null>(null);

  const originalContainerRef = useRef<HTMLDivElement>(null);
  const patchedContainerRef = useRef<HTMLDivElement>(null);

  const handleCopyPatched = () => {
    navigator.clipboard.writeText(patchedCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const originalLines = originalCode.split('\n');
  const patchedLines = patchedCode.split('\n');

  const isLineAddition = (line: string): boolean => {
    const trimmed = line.trim();
    return (
      trimmed.includes('REMEDIATION') ||
      trimmed.includes('ReentrancyGuard') ||
      trimmed.includes('nonReentrant') ||
      trimmed.includes('require(') ||
      trimmed.includes('balances[msg.sender] = 0;')
    );
  };

  const isLineVulnerable = (line: string): boolean => {
    const trimmed = line.trim();
    return (
      trimmed.includes('msg.sender.call{value:') ||
      trimmed.includes('balances[msg.sender] -=') ||
      (trimmed.includes('call.value') && !trimmed.includes('require'))
    );
  };

  const additionIndices = patchedLines
    .map((l, idx) => (isLineAddition(l) ? idx : -1))
    .filter(idx => idx !== -1);

  const scrollToChange = (direction: 'next' | 'prev') => {
    if (additionIndices.length === 0) return;
    let nextIdx = 0;
    if (highlightedChangeIdx === null) {
      nextIdx = direction === 'next' ? additionIndices[0] : additionIndices[additionIndices.length - 1];
    } else {
      const currentPos = additionIndices.indexOf(highlightedChangeIdx);
      if (direction === 'next') {
        nextIdx = additionIndices[(currentPos + 1) % additionIndices.length];
      } else {
        nextIdx = additionIndices[(currentPos - 1 + additionIndices.length) % additionIndices.length];
      }
    }
    setHighlightedChangeIdx(nextIdx);

    const targetEl = document.getElementById(`patched-line-${nextIdx}`);
    if (targetEl) {
      targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      targetEl.focus();
    }
  };

  const handleTabKeyDown = (e: React.KeyboardEvent, currentMode: 'side-by-side' | 'patched-only') => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const newMode = currentMode === 'side-by-side' ? 'patched-only' : 'side-by-side';
      setViewMode(newMode);
    }
  };

  return (
    <div className="bg-[#111317] rounded-[4px] border border-[#22252c] p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.04)]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#1c1f26]">
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#ededed] font-mono">
              Automated Remediation &amp; Hardened Patch
            </h2>
            <span
              className="px-2 py-0.5 rounded-[2px] text-[10px] font-mono bg-[#0f281b] text-[#86efac] border border-[#166534] font-bold"
              aria-label="Status: Mitigated against exploits"
            >
              Mitigated
            </span>
          </div>
          <p className="text-[11px] text-[#94a3b8] mt-0.5">
            Verified remediation conforming to OpenZeppelin security standards and Checks-Effects-Interactions (CEI)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Diff View Mode Tabs */}
          <div
            className="bg-[#0e1013] p-0.5 rounded-[2px] border border-[#262b36] text-xs flex"
            role="tablist"
            aria-label="Diff viewer display mode"
          >
            <button
              id="diff-tab-side-by-side"
              role="tab"
              aria-selected={viewMode === 'side-by-side'}
              aria-controls="diff-panel-side-by-side"
              tabIndex={viewMode === 'side-by-side' ? 0 : -1}
              onClick={() => setViewMode('side-by-side')}
              onKeyDown={(e) => handleTabKeyDown(e, 'side-by-side')}
              className={`h-6 px-2.5 rounded-[2px] text-[11px] font-mono font-medium transition-colors cursor-pointer focus:outline-none focus:ring-1 focus:ring-[#3b82f6] ${
                viewMode === 'side-by-side'
                  ? 'bg-[#20232a] text-white border border-[#4b5563]'
                  : 'text-[#94a3b8] hover:text-white'
              }`}
            >
              Side-by-Side
            </button>
            <button
              id="diff-tab-patched-only"
              role="tab"
              aria-selected={viewMode === 'patched-only'}
              aria-controls="diff-panel-patched-only"
              tabIndex={viewMode === 'patched-only' ? 0 : -1}
              onClick={() => setViewMode('patched-only')}
              onKeyDown={(e) => handleTabKeyDown(e, 'patched-only')}
              className={`h-6 px-2.5 rounded-[2px] text-[11px] font-mono font-medium transition-colors cursor-pointer focus:outline-none focus:ring-1 focus:ring-[#3b82f6] ${
                viewMode === 'patched-only'
                  ? 'bg-[#20232a] text-white border border-[#4b5563]'
                  : 'text-[#94a3b8] hover:text-white'
              }`}
            >
              Remediated Only
            </button>
          </div>

          {/* Jump to Diff Buttons for Keyboard Users */}
          {additionIndices.length > 0 && (
            <div className="flex items-center space-x-1" role="group" aria-label="Navigate through patch changes">
              <button
                type="button"
                onClick={() => scrollToChange('prev')}
                aria-label="Previous change difference"
                className="h-7 w-7 rounded-[2px] bg-[#14161b] hover:bg-[#1a1d24] text-[#94a3b8] hover:text-white border border-[#2b303a] flex items-center justify-center cursor-pointer focus:outline-none focus:ring-1 focus:ring-[#3b82f6]"
                title="Previous change"
              >
                <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => scrollToChange('next')}
                aria-label="Next change difference"
                className="h-7 w-7 rounded-[2px] bg-[#14161b] hover:bg-[#1a1d24] text-[#94a3b8] hover:text-white border border-[#2b303a] flex items-center justify-center cursor-pointer focus:outline-none focus:ring-1 focus:ring-[#3b82f6]"
                title="Next change"
              >
                <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          )}

          {/* Copy Button */}
          <button
            type="button"
            onClick={handleCopyPatched}
            aria-label="Copy remediated safe Solidity contract code to clipboard"
            className="h-7 px-2.5 rounded-[2px] bg-[#14161b] hover:bg-[#1a1d24] text-[#cbd5e1] hover:text-white border border-[#2b303a] text-[11px] font-mono font-medium flex items-center space-x-1.5 transition-colors cursor-pointer focus:outline-none focus:ring-1 focus:ring-[#3b82f6]"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-[#10b981]" aria-hidden="true" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-[#94a3b8]" aria-hidden="true" />
            )}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>

          {/* Verify Button */}
          <button
            type="button"
            id="test-patched-btn"
            onClick={() => onTestPatchedCode(patchedCode)}
            aria-label="Verify patched contract: Load into editor and re-run full audit pipeline"
            className="h-7 px-3 rounded-[2px] bg-[#047857] hover:bg-[#059669] text-white text-[11px] font-mono font-medium flex items-center space-x-1.5 shadow-sm transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#10b981]"
            title="Load patched code into editor and re-run audit pipeline to confirm safety score"
          >
            <Play className="w-3 h-3 fill-current" aria-hidden="true" />
            <span>Verify Patched Contract</span>
          </button>
        </div>
      </div>

      {/* Screen Reader Live Region */}
      <div className="sr-only" aria-live="polite">
        {`Displaying code diff in ${viewMode} mode. Total patched lines: ${patchedLines.length}. ${additionIndices.length} security hardening modifications applied.`}
      </div>

      {/* Prominent Automated Scan Disclaimer */}
      <div className="my-3">
        <AuditDisclaimerBanner variant="compact" />
      </div>

      {/* Explanation Banner */}
      <div className="p-2.5 my-3 rounded-[2px] bg-[#0c1611] border border-[#166534] text-[11px] text-[#a7f3d0] leading-relaxed flex items-start space-x-2">
        <ShieldCheck className="w-3.5 h-3.5 text-[#34d399] shrink-0 mt-0.5" aria-hidden="true" />
        <div>
          <strong className="text-[#86efac] font-medium mr-1">Remediation Mechanics:</strong>
          {explanation}
        </div>
      </div>

      {/* Accessible Diff Legend */}
      <div
        className="flex items-center space-x-4 mb-2 px-1 text-[11px] text-[#94a3b8] font-mono"
        role="note"
        aria-label="Diff color and syntax legend"
      >
        <span className="flex items-center space-x-1.5">
          <span className="w-2.5 h-2.5 rounded-[1px] bg-[#2d1216] border border-[#ef4444] inline-block" aria-hidden="true" />
          <span className="text-[#fca5a5] font-semibold" aria-hidden="true">-</span>
          <span>Removed Insecure Pattern</span>
        </span>
        <span className="flex items-center space-x-1.5">
          <span className="w-2.5 h-2.5 rounded-[1px] bg-[#0f281b] border border-[#22c55e] inline-block" aria-hidden="true" />
          <span className="text-[#86efac] font-semibold" aria-hidden="true">+</span>
          <span>Added Security Hardening</span>
        </span>
      </div>

      {/* Code Display */}
      {viewMode === 'side-by-side' ? (
        <div
          id="diff-panel-side-by-side"
          role="tabpanel"
          aria-labelledby="diff-tab-side-by-side"
          className="grid grid-cols-1 md:grid-cols-2 gap-2.5 font-mono text-xs"
        >
          {/* Original Column */}
          <div className="rounded-[2px] border border-[#2b303a] bg-[#0a0b0d] overflow-hidden flex flex-col">
            <div className="px-2.5 py-1.5 bg-[#1f1113] border-b border-[#4c1d24] text-[11px] font-medium text-[#fca5a5] flex items-center justify-between">
              <span>Original Vulnerable Contract</span>
              <span className="text-[10px] text-[#94a3b8]">{originalLines.length} lines</span>
            </div>
            <div
              ref={originalContainerRef}
              tabIndex={0}
              role="region"
              aria-label="Original contract source code viewer"
              className="p-2.5 overflow-x-auto max-h-[440px] overflow-y-auto space-y-0.5 leading-5 text-[11px] text-[#cbd5e1] focus:outline-none focus:ring-1 focus:ring-[#3b82f6]"
            >
              {originalLines.map((line, idx) => {
                const isVuln = isLineVulnerable(line);
                return (
                  <div
                    key={idx}
                    className={`flex ${isVuln ? 'bg-[#2b1216] text-[#fca5a5] border-l-2 border-[#ef4444] px-1' : 'px-1'}`}
                  >
                    <span className="w-8 select-none text-[#94a3b8] pr-2 text-right shrink-0" aria-hidden="true">
                      {idx + 1}
                    </span>
                    {isVuln ? (
                      <del className="whitespace-pre no-underline">
                        <span className="sr-only">{`Line ${idx + 1}, vulnerable line removed: `}</span>
                        <span className="text-[#fca5a5] mr-1.5 select-none font-bold" aria-hidden="true">-</span>
                        {line || ' '}
                      </del>
                    ) : (
                      <span className="whitespace-pre">
                        <span className="sr-only">{`Line ${idx + 1}: `}</span>
                        {line || ' '}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Patched Column */}
          <div className="rounded-[2px] border border-[#2b303a] bg-[#0a0b0d] overflow-hidden flex flex-col">
            <div className="px-2.5 py-1.5 bg-[#0f241a] border-b border-[#1b4332] text-[11px] font-medium text-[#86efac] flex items-center justify-between">
              <span>Remediated Safe Contract</span>
              <span className="text-[10px] text-[#94a3b8]">{patchedLines.length} lines</span>
            </div>
            <div
              ref={patchedContainerRef}
              tabIndex={0}
              role="region"
              aria-label="Remediated contract safe diff viewer"
              className="p-2.5 overflow-x-auto max-h-[440px] overflow-y-auto space-y-0.5 leading-5 text-[11px] text-[#ededed] focus:outline-none focus:ring-1 focus:ring-[#3b82f6]"
            >
              {patchedLines.map((line, idx) => {
                const isAddition = isLineAddition(line);
                const isTargeted = highlightedChangeIdx === idx;
                return (
                  <div
                    id={`patched-line-${idx}`}
                    key={idx}
                    tabIndex={isAddition ? 0 : undefined}
                    className={`flex transition-colors ${
                      isAddition
                        ? 'bg-[#0f281b] text-[#86efac] font-medium border-l-2 border-[#22c55e] px-1'
                        : 'px-1'
                    } ${isTargeted ? 'ring-2 ring-[#3b82f6]' : ''}`}
                  >
                    <span className="w-8 select-none text-[#94a3b8] pr-2 text-right shrink-0" aria-hidden="true">
                      {idx + 1}
                    </span>
                    {isAddition ? (
                      <ins className="whitespace-pre no-underline">
                        <span className="sr-only">{`Line ${idx + 1}, added security patch: `}</span>
                        <span className="text-[#86efac] mr-1.5 select-none font-bold" aria-hidden="true">+</span>
                        {line || ' '}
                      </ins>
                    ) : (
                      <span className="whitespace-pre">
                        <span className="sr-only">{`Line ${idx + 1}: `}</span>
                        {line || ' '}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        /* Patched Only View */
        <div
          id="diff-panel-patched-only"
          role="tabpanel"
          aria-labelledby="diff-tab-patched-only"
          className="rounded-[2px] border border-[#2b303a] bg-[#0a0b0d] overflow-hidden"
        >
          <div className="px-2.5 py-1.5 bg-[#0f241a] border-b border-[#1b4332] text-[11px] font-medium text-[#86efac] flex items-center justify-between">
            <span>Remediated Safe Solidity Contract</span>
            <span className="text-[10px] text-[#94a3b8]">{patchedLines.length} lines</span>
          </div>
          <pre
            tabIndex={0}
            role="region"
            aria-label="Complete remediated Solidity contract source"
            className="p-2.5 overflow-x-auto max-h-[440px] overflow-y-auto font-mono text-[11px] text-[#ededed] leading-5 whitespace-pre focus:outline-none focus:ring-1 focus:ring-[#3b82f6]"
          >
            {patchedCode}
          </pre>
        </div>
      )}
    </div>
  );
};
