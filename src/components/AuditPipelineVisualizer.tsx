import React from 'react';
import { Cpu, FileCode, Check, AlertCircle, ShieldAlert, Terminal, Zap } from 'lucide-react';
import { AstMetrics } from '../types';

interface PipelineVisualizerProps {
  currentStage: 'idle' | 'ast' | 'rules' | 'neural' | 'fuzzer' | 'evm' | 'complete';
  astMetrics: AstMetrics | null;
  ruleCount: number;
  neuralCount: number;
  invariantsTested: number;
  exploitConfirmed: boolean;
}

export const AuditPipelineVisualizer: React.FC<PipelineVisualizerProps> = ({
  currentStage,
  astMetrics,
  ruleCount,
  neuralCount,
  invariantsTested,
  exploitConfirmed,
}) => {
  const stages = [
    {
      id: 'ast',
      index: '01',
      title: 'AST & CFG Lexer',
      subtitle: 'Obfuscation & Call Graph',
      icon: FileCode,
      metrics: astMetrics ? `${astMetrics.functionCount} fn · ${astMetrics.totalLines} lines (Cpx: ${astMetrics.cyclomaticComplexity})` : 'Grammar tokenization',
    },
    {
      id: 'rules',
      index: '02',
      title: 'Deterministic Rules',
      subtitle: 'SWC/CWE Pattern Heuristics',
      icon: ShieldAlert,
      metrics: astMetrics ? `${ruleCount} static triggers` : 'Static rule matching',
    },
    {
      id: 'neural',
      index: '03',
      title: 'Neural Classifier',
      subtitle: 'Zero-Day Semantics',
      icon: Cpu,
      metrics: astMetrics ? `${neuralCount} adversarial findings` : 'Semantic vector model',
    },
    {
      id: 'fuzzer',
      index: '04',
      title: 'Property Fuzzer',
      subtitle: '14,000+ Permutations',
      icon: Zap,
      metrics: astMetrics ? `${invariantsTested} formal properties` : 'Echidna fuzz engine',
    },
    {
      id: 'evm',
      index: '05',
      title: 'Virtual EVM Sandbox',
      subtitle: 'Ganache Testnet Simulation',
      icon: Terminal,
      metrics: astMetrics ? (exploitConfirmed ? 'Exploit Verified (Drained)' : 'State Preserved (Safe)') : 'State transition harness',
    },
  ];

  const getStageStatus = (stageId: string) => {
    const order = ['idle', 'ast', 'rules', 'neural', 'fuzzer', 'evm', 'complete'];
    const currentIdx = order.indexOf(currentStage);
    const stageIdx = order.indexOf(stageId);

    if (currentStage === 'complete' || currentIdx > stageIdx) return 'completed';
    if (currentIdx === stageIdx) return 'active';
    return 'pending';
  };

  return (
    <section
      role="region"
      aria-label="Hybrid Audit Architecture and Execution Pipeline"
      className="bg-[#111317] border border-[#22252c] rounded-[4px] p-3.5 mb-6 shadow-[0_1px_2px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.04)]"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3 pb-2.5 border-b border-[#1c1f26]">
        <div className="flex items-center space-x-2">
          <span className="w-2 h-2 rounded-[1px] bg-[#3b82f6]" aria-hidden="true" />
          <h2 className="label-caps text-[#ededed] text-xs font-semibold uppercase tracking-wider font-mono">
            Hybrid Audit Architecture &amp; Execution Pipeline
          </h2>
        </div>
        <div className="font-mono text-[11px] text-[#94a3b8] flex items-center space-x-1.5" aria-hidden="true">
          <span>AST</span>
          <span className="text-[#64748b]">→</span>
          <span>Heuristics</span>
          <span className="text-[#64748b]">→</span>
          <span>Neural</span>
          <span className="text-[#64748b]">→</span>
          <span>Fuzzer</span>
          <span className="text-[#64748b]">→</span>
          <span className="text-[#ededed]">EVM</span>
        </div>
      </div>

      {/* Screen Reader Live Stage Announcer */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {currentStage === 'complete'
          ? 'Audit scan pipeline complete. All 5 stages analyzed successfully.'
          : currentStage === 'idle'
          ? 'Audit scan pipeline ready. Press Run Audit to begin.'
          : `Audit pipeline executing stage: ${currentStage.toUpperCase()}`}
      </div>

      <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 list-none m-0 p-0">
        {stages.map((stage) => {
          const status = getStageStatus(stage.id);
          const Icon = stage.icon;
          const statusText = status === 'completed' ? 'Completed' : status === 'active' ? 'Currently executing' : 'Pending';

          return (
            <li
              key={stage.id}
              tabIndex={0}
              aria-current={status === 'active' ? 'step' : undefined}
              aria-label={`Step ${stage.index}: ${stage.title}. ${stage.subtitle}. Status: ${statusText}. Metrics: ${stage.metrics}`}
              className={`p-2.5 rounded-[3px] border transition-all relative flex flex-col justify-between focus:outline-none focus:ring-2 focus:ring-[#3b82f6] ${
                status === 'completed'
                  ? 'bg-[#14161b] border-[#2b303a] text-[#ededed]'
                  : status === 'active'
                  ? 'bg-[#15233d] border-[#3b82f6] text-white shadow-[0_1px_4px_rgba(59,130,246,0.3)] ring-1 ring-[#3b82f6]'
                  : 'bg-[#0e1013] border-[#222731] text-[#94a3b8]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center space-x-1.5">
                    <span className="font-mono text-[10px] text-[#94a3b8] font-bold">{stage.index}</span>
                    <Icon
                      className={`w-3.5 h-3.5 ${
                        status === 'active' ? 'text-[#60a5fa]' : status === 'completed' ? 'text-[#34d399]' : 'text-[#64748b]'
                      }`}
                      aria-hidden="true"
                    />
                  </div>
                  {status === 'completed' && (
                    <div
                      className="w-4 h-4 rounded-[2px] bg-[#0f281b] border border-[#166534] flex items-center justify-center"
                      title="Stage completed"
                    >
                      <Check className="w-2.5 h-2.5 text-[#34d399]" aria-hidden="true" />
                      <span className="sr-only">Completed</span>
                    </div>
                  )}
                  {status === 'active' && (
                    <div className="flex items-center space-x-1 text-[10px] font-mono text-[#60a5fa]">
                      <span className="w-2 h-2 rounded-full bg-[#3b82f6] animate-pulse inline-block" aria-hidden="true" />
                      <span className="sr-only">Active</span>
                    </div>
                  )}
                </div>

                <div className="text-xs font-medium tracking-tight mb-0.5 truncate text-[#ededed]">{stage.title}</div>
                <div className="text-[10px] text-[#94a3b8] leading-tight mb-2 truncate">{stage.subtitle}</div>
              </div>

              <div className="text-[10px] font-mono px-2 py-1 rounded-[2px] bg-[#0a0b0d] border border-[#222731] text-[#cbd5e1] truncate">
                {stage.metrics}
              </div>
            </li>
          );
        })}
      </ol>

      {astMetrics && astMetrics.obfuscationPatternsFound.length > 0 && (
        <div
          role="status"
          className="mt-3 px-3 py-2 rounded-[3px] bg-[#22170d] border border-[#78350f] text-xs text-[#fde047] flex items-center space-x-2"
        >
          <AlertCircle className="w-3.5 h-3.5 text-[#f59e0b] shrink-0" aria-hidden="true" />
          <div className="truncate text-[11px] font-mono">
            <span className="font-semibold text-white">Obfuscation ({astMetrics.obfuscationScore}/100): </span>
            <span>{astMetrics.obfuscationPatternsFound.join(' · ')}</span>
          </div>
        </div>
      )}
    </section>
  );
};
