import React, { useState, useRef } from 'react';
import { SAMPLE_CONTRACTS } from '../data/sampleContracts';
import { SampleContract, ObfuscationConfig, Vulnerability } from '../types';
import { Code, Upload, Copy, Check, RotateCcw, AlertTriangle, Flame } from 'lucide-react';

interface ContractEditorProps {
  code: string;
  onChangeCode: (newCode: string) => void;
  selectedSampleId: string;
  onSelectSample: (sample: SampleContract) => void;
  onApplyObfuscation: (config: ObfuscationConfig) => void;
  vulnerabilities: Vulnerability[];
  isObfuscating: boolean;
}

export const ContractEditor: React.FC<ContractEditorProps> = ({
  code,
  onChangeCode,
  selectedSampleId,
  onSelectSample,
  onApplyObfuscation,
  vulnerabilities,
  isObfuscating,
}) => {
  const [showObfuscationPanel, setShowObfuscationPanel] = useState(false);
  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [obfuscationConfig, setObfuscationConfig] = useState<ObfuscationConfig>({
    variableNameScrambling: true,
    misleadingComments: true,
    deadCodeInjection: true,
    opaquePredicates: false,
    inheritanceFlattening: false,
  });

  const currentSample = SAMPLE_CONTRACTS.find(s => s.id === selectedSampleId) || SAMPLE_CONTRACTS[0];

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        onChangeCode(content);
      }
    };
    reader.readAsText(file);
  };

  const vulnerableLineNumbers = new Set<number>();
  vulnerabilities.forEach(v => {
    if (v.line > 0) vulnerableLineNumbers.add(v.line);
  });

  const lines = code.split('\n');

  return (
    <div className="bg-[#111317] rounded-[4px] border border-[#22252c] shadow-[0_1px_2px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.04)] overflow-hidden flex flex-col h-full">
      {/* Top Bar: File Tab & Actions */}
      <div className="bg-[#0e1013] px-3.5 py-2.5 border-b border-[#20232a] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center space-x-2">
          <div className="h-6 px-2 rounded-[3px] bg-[#16181f] border border-[#262930] flex items-center space-x-1.5 text-xs text-white">
            <span className="w-1.5 h-1.5 rounded-full bg-[#3b82f6]" aria-hidden="true" />
            <span className="font-mono text-[11px] font-medium">{currentSample.name.split(' ')[0]}.sol</span>
          </div>
          <span className="font-mono text-[10px] text-[#94a3b8]">solc ^0.8.20</span>
        </div>

        {/* Action buttons */}
        <div className="flex items-center space-x-1.5">
          <button
            id="toggle-obfuscator-btn"
            type="button"
            onClick={() => setShowObfuscationPanel(!showObfuscationPanel)}
            aria-expanded={showObfuscationPanel}
            aria-controls="adversarial-obfuscator-panel"
            aria-label="Configure adversarial obfuscation vectors"
            className={`h-7 px-2.5 rounded-[3px] text-xs font-medium border flex items-center space-x-1.5 transition-colors cursor-pointer focus:outline-none focus:ring-1 focus:ring-[#f59e0b] ${
              showObfuscationPanel
                ? 'bg-[#241a0d] border-[#78350f] text-[#fde047]'
                : 'bg-[#14161b] hover:bg-[#1a1d24] text-[#cbd5e1] hover:text-white border-[#2b303a]'
            }`}
            title="Configure adversarial obfuscation vectors"
          >
            <Flame className="w-3 h-3 text-[#f59e0b]" aria-hidden="true" />
            <span>Obfuscator</span>
          </button>

          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            accept=".sol,.txt"
            className="hidden"
            aria-label="Upload custom Solidity file input"
          />

          <button
            id="upload-solidity-btn"
            type="button"
            onClick={() => fileInputRef.current?.click()}
            aria-label="Upload custom Solidity smart contract file"
            className="h-7 px-2.5 rounded-[3px] text-xs font-medium bg-[#14161b] hover:bg-[#1a1d24] text-[#cbd5e1] hover:text-white border border-[#2b303a] flex items-center space-x-1 transition-colors cursor-pointer focus:outline-none focus:ring-1 focus:ring-[#3b82f6]"
            title="Upload custom .sol contract"
          >
            <Upload className="w-3 h-3" aria-hidden="true" />
            <span className="hidden sm:inline">Upload</span>
          </button>

          <button
            id="copy-code-btn"
            type="button"
            onClick={handleCopy}
            aria-label="Copy contract source code to clipboard"
            className="h-7 w-7 rounded-[3px] bg-[#14161b] hover:bg-[#1a1d24] text-[#cbd5e1] hover:text-white border border-[#2b303a] flex items-center justify-center transition-colors cursor-pointer focus:outline-none focus:ring-1 focus:ring-[#3b82f6]"
            title="Copy contract source"
          >
            {copied ? (
              <Check className="w-3 h-3 text-[#10b981]" aria-hidden="true" />
            ) : (
              <Copy className="w-3 h-3 text-[#94a3b8]" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Contract Preset Selector */}
      <div className="px-3.5 py-2.5 bg-[#0f1115] border-b border-[#1c1e24]" role="region" aria-label="Preset contract vulnerability targets">
        <div className="label-caps mb-1.5 text-xs font-semibold uppercase tracking-wider text-[#ededed] font-mono">
          Adversarial Test Suite Benchmark
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
          {SAMPLE_CONTRACTS.map((sample) => {
            const isSelected = sample.id === selectedSampleId;
            return (
              <button
                key={sample.id}
                id={`sample-select-${sample.id}`}
                type="button"
                aria-pressed={isSelected}
                aria-label={`Target preset: ${sample.name}. Category: ${sample.category}. Difficulty: ${sample.difficulty}`}
                onClick={() => onSelectSample(sample)}
                className={`text-left p-2 rounded-[3px] border transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#3b82f6] ${
                  isSelected
                    ? 'bg-[#15233d] border-[#3b82f6] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] ring-1 ring-[#3b82f6]'
                    : 'bg-[#111317] hover:bg-[#16181f] border-[#222731] text-[#cbd5e1]'
                }`}
              >
                <div className="flex items-center justify-between gap-1 mb-0.5">
                  <span className="text-xs font-medium truncate text-[#ededed]">{sample.name.split('(')[0]}</span>
                  <span className={`text-[9px] px-1.5 py-0.5 rounded-[2px] font-mono uppercase whitespace-nowrap font-semibold ${
                    sample.difficulty === 'Extreme Zero-Day'
                      ? 'bg-[#291215] text-[#fca5a5] border border-[#7f1d1d]'
                      : sample.difficulty === 'Hard'
                      ? 'bg-[#241a0d] text-[#fde047] border border-[#78350f]'
                      : 'bg-[#121d2d] text-[#93c5fd] border border-[#1e3a5f]'
                  }`}>
                    {sample.difficulty}
                  </span>
                </div>
                <p className="text-[10px] text-[#94a3b8] truncate font-mono">
                  {sample.category}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Target Contract Context */}
      {currentSample && (
        <div className="px-3.5 py-2 bg-[#0c0d10] border-b border-[#1c1e24] text-xs flex items-start space-x-2" role="status">
          <AlertTriangle className="w-3.5 h-3.5 text-[#f59e0b] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="text-[#cbd5e1] leading-relaxed text-[11px]">
            <strong className="font-semibold text-white">Auditor Context: </strong>
            {currentSample.hiddenFlawHint}
          </div>
        </div>
      )}

      {/* Adversarial Obfuscation Injector Drawer */}
      {showObfuscationPanel && (
        <div id="adversarial-obfuscator-panel" className="p-3.5 bg-[#14161b] border-b border-[#252830]">
          <div className="flex items-center justify-between mb-2 pb-1.5 border-b border-[#1f232b]">
            <div className="flex items-center space-x-1.5">
              <Flame className="w-3.5 h-3.5 text-[#f59e0b]" aria-hidden="true" />
              <h3 className="label-caps text-[#fde047] font-semibold text-xs uppercase tracking-wider font-mono">
                Adversarial Code Obfuscation Generator
              </h3>
            </div>
            <span className="text-[10px] text-[#94a3b8] font-mono">
              Simulates evasion tactics
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3 text-xs">
            <label className="flex items-center space-x-2 p-2 rounded-[3px] bg-[#0e1013] border border-[#20232a] text-[#ededed] cursor-pointer hover:border-[#3b82f6]">
              <input
                type="checkbox"
                checked={obfuscationConfig.variableNameScrambling}
                onChange={(e) => setObfuscationConfig({ ...obfuscationConfig, variableNameScrambling: e.target.checked })}
                className="rounded-[2px] border-[#2b2f3a] text-[#2563eb] focus:ring-1 focus:ring-[#3b82f6]"
              />
              <span>Homoglyphs &amp; Variable Scramble</span>
            </label>

            <label className="flex items-center space-x-2 p-2 rounded-[3px] bg-[#0e1013] border border-[#20232a] text-[#ededed] cursor-pointer hover:border-[#3b82f6]">
              <input
                type="checkbox"
                checked={obfuscationConfig.misleadingComments}
                onChange={(e) => setObfuscationConfig({ ...obfuscationConfig, misleadingComments: e.target.checked })}
                className="rounded-[2px] border-[#2b2f3a] text-[#2563eb] focus:ring-1 focus:ring-[#3b82f6]"
              />
              <span>Misleading NatSpec ("Safe/Audited")</span>
            </label>

            <label className="flex items-center space-x-2 p-2 rounded-[3px] bg-[#0e1013] border border-[#20232a] text-[#ededed] cursor-pointer hover:border-[#3b82f6]">
              <input
                type="checkbox"
                checked={obfuscationConfig.deadCodeInjection}
                onChange={(e) => setObfuscationConfig({ ...obfuscationConfig, deadCodeInjection: e.target.checked })}
                className="rounded-[2px] border-[#2b2f3a] text-[#2563eb] focus:ring-1 focus:ring-[#3b82f6]"
              />
              <span>Dead Code / Decoy Functions</span>
            </label>

            <label className="flex items-center space-x-2 p-2 rounded-[3px] bg-[#0e1013] border border-[#20232a] text-[#ededed] cursor-pointer hover:border-[#3b82f6]">
              <input
                type="checkbox"
                checked={obfuscationConfig.opaquePredicates}
                onChange={(e) => setObfuscationConfig({ ...obfuscationConfig, opaquePredicates: e.target.checked })}
                className="rounded-[2px] border-[#2b2f3a] text-[#2563eb] focus:ring-1 focus:ring-[#3b82f6]"
              />
              <span>Opaque Predicates in require()</span>
            </label>
          </div>

          <div className="flex items-center justify-end space-x-2">
            <button
              type="button"
              onClick={() => onSelectSample(currentSample)}
              className="h-7 px-2.5 rounded-[3px] text-xs text-[#cbd5e1] hover:text-white bg-[#0e1013] hover:bg-[#1a1d24] border border-[#252830] flex items-center space-x-1 cursor-pointer focus:outline-none focus:ring-1 focus:ring-[#3b82f6]"
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              <span>Reset Clean</span>
            </button>
            <button
              id="apply-obfuscation-btn"
              type="button"
              onClick={() => onApplyObfuscation(obfuscationConfig)}
              disabled={isObfuscating}
              aria-busy={isObfuscating}
              className="h-7 px-3 rounded-[3px] text-xs font-medium bg-[#d97706] hover:bg-[#b45309] text-white flex items-center space-x-1.5 shadow-[0_1px_2px_rgba(0,0,0,0.4)] cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#f59e0b]"
            >
              <span>{isObfuscating ? 'Transforming...' : 'Inject Obfuscation'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Code Textarea / Line Numbered View */}
      <div className="relative flex-1 min-h-[420px] bg-[#0a0b0d] font-mono text-xs flex overflow-hidden">
        {/* Line numbers column: aria-hidden to avoid repeating for screen readers */}
        <div
          className="w-11 bg-[#0d0e12] border-r border-[#1c1e24] text-[#94a3b8] select-none py-3 text-right pr-2.5 shrink-0 font-mono overflow-hidden"
          aria-hidden="true"
        >
          {lines.map((_, i) => {
            const lineNum = i + 1;
            const isVulnerable = vulnerableLineNumbers.has(lineNum);
            return (
              <div
                key={i}
                className={`leading-5 text-[11px] ${
                  isVulnerable ? 'text-[#fca5a5] font-semibold bg-[#291215] -mr-2.5 pr-2.5 border-l-2 border-[#ef4444]' : ''
                }`}
              >
                {lineNum}
              </div>
            );
          })}
        </div>

        {/* Raw code editor */}
        <textarea
          id="contract-source-textarea"
          value={code}
          onChange={(e) => onChangeCode(e.target.value)}
          spellCheck={false}
          aria-label="Solidity Smart Contract Source Code Editor"
          className="flex-1 w-full p-3 bg-transparent text-[#ededed] resize-none outline-none font-mono text-[12px] leading-5 whitespace-pre selection:bg-[#2563eb]/30 selection:text-white overflow-auto focus:ring-1 focus:ring-[#3b82f6]"
        />
      </div>

      {/* Editor Footer Status */}
      <div className="px-3.5 py-1.5 bg-[#0e1013] border-t border-[#1c1e24] flex items-center justify-between text-[11px] text-[#94a3b8] font-mono">
        <div className="flex items-center space-x-3">
          <span>Lines: {lines.length}</span>
          <span>Size: {Math.round(code.length / 1024 * 10) / 10} KB</span>
          <span>Compiler: 0.8.20</span>
        </div>
        <div>
          {vulnerabilities.length > 0 ? (
            <span className="text-[#fca5a5] flex items-center space-x-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#ef4444]" aria-hidden="true" />
              <span>{vulnerabilities.length} Flaws Flagged</span>
            </span>
          ) : (
            <span className="text-[#cbd5e1]">Pipeline Ready</span>
          )}
        </div>
      </div>
    </div>
  );
};
