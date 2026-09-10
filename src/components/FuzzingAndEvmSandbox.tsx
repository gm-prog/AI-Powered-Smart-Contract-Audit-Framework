import React, { useState } from 'react';
import { FuzzingResult, VirtualEvmState } from '../types';
import { Terminal, ShieldAlert, ShieldCheck, Zap, Activity, AlertTriangle, ArrowRight, Play, CheckCircle2, XCircle } from 'lucide-react';
import { AuditDisclaimerBanner } from './AuditDisclaimerBanner';

interface FuzzingAndEvmSandboxProps {
  fuzzingResult: FuzzingResult;
  evmState: VirtualEvmState;
  onReplayExploit?: () => void;
}

export const FuzzingAndEvmSandbox: React.FC<FuzzingAndEvmSandboxProps> = ({
  fuzzingResult,
  evmState,
  onReplayExploit,
}) => {
  const [activeTab, setActiveTab] = useState<'trace' | 'invariants' | 'storage'>('trace');

  const tabs: Array<{ id: 'trace' | 'invariants' | 'storage'; label: string }> = [
    { id: 'trace', label: `Call Trace (${fuzzingResult.trace.length} Steps)` },
    { id: 'invariants', label: `Formal Invariants (${fuzzingResult.violatedInvariants.length} Breached)` },
    { id: 'storage', label: 'Storage Slots' },
  ];

  const handleTabKeyDown = (e: React.KeyboardEvent, currentId: 'trace' | 'invariants' | 'storage') => {
    const tabIds: Array<'trace' | 'invariants' | 'storage'> = ['trace', 'invariants', 'storage'];
    const currentIdx = tabIds.indexOf(currentId);

    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      const nextId = tabIds[(currentIdx + 1) % tabIds.length];
      setActiveTab(nextId);
      document.getElementById(`fuzz-tab-${nextId}`)?.focus();
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      const prevId = tabIds[(currentIdx - 1 + tabIds.length) % tabIds.length];
      setActiveTab(prevId);
      document.getElementById(`fuzz-tab-${prevId}`)?.focus();
    }
  };

  return (
    <div className="bg-[#111317] rounded-[4px] border border-[#22252c] p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.04)]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#1c1f26]">
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#ededed] font-mono">
              Dynamic Invariant Fuzzing &amp; Local EVM Testnet Sandbox
            </h2>
            <span className="px-1.5 py-0.5 rounded-[2px] text-[10px] font-mono bg-[#14161b] text-[#cbd5e1] border border-[#252830]">
              Ganache Testnet
            </span>
          </div>
          <p className="text-[11px] text-[#94a3b8] mt-0.5">
            Echidna-style sequence generation testing formal invariants and simulating exploit payload execution
          </p>
        </div>

        {/* Exploit Status Pill */}
        <div className="flex items-center space-x-2">
          {fuzzingResult.exploitFeasible ? (
            <div
              className="h-7 px-2.5 rounded-[3px] bg-[#2d1216] border border-[#7f1d1d] text-[#fca5a5] flex items-center space-x-1.5 font-mono text-[11px]"
              aria-label="Simulation Status: Exploit Verified"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#ef4444]" aria-hidden="true" />
              <span className="font-semibold">EXPLOIT VERIFIED</span>
            </div>
          ) : (
            <div
              className="h-7 px-2.5 rounded-[3px] bg-[#0f281b] border border-[#166534] text-[#86efac] flex items-center space-x-1.5 font-mono text-[11px]"
              aria-label="Simulation Status: Invariants Preserved"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#22c55e]" aria-hidden="true" />
              <span className="font-semibold">INVARIANTS PRESERVED</span>
            </div>
          )}
        </div>
      </div>

      {/* Prominent Automated Scan Disclaimer */}
      <div className="mt-3">
        <AuditDisclaimerBanner variant="compact" />
      </div>

      {/* Local EVM Accounts & Balance Delta Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 my-3">
        {/* Contract Vault Account */}
        <div className="p-3 rounded-[3px] bg-[#0e1013] border border-[#1c1e24] relative overflow-hidden">
          <div className="text-[10px] font-mono text-[#94a3b8] mb-1 flex items-center justify-between">
            <span>Target Contract Vault</span>
            <span className="text-[9px] px-1 py-0.5 rounded-[2px] bg-[#14161b] text-[#cbd5e1] font-mono">
              {evmState.contractAddress.slice(0, 8)}...
            </span>
          </div>
          <div className="text-lg font-bold font-mono text-white flex items-baseline space-x-2">
            <span>{evmState.contractBalanceEth.toFixed(2)} ETH</span>
            {fuzzingResult.fundsDrainedEth > 0 && (
              <span className="text-[11px] font-medium text-[#fca5a5]">
                (-{fuzzingResult.fundsDrainedEth.toFixed(2)} Drained)
              </span>
            )}
          </div>
          <div className="text-[10px] text-[#94a3b8] mt-1 font-mono">
            State: {fuzzingResult.exploitFeasible ? 'Liquidity Drained to 0' : 'Solvent & Balanced'}
          </div>
        </div>

        {/* Attacker Account */}
        <div className="p-3 rounded-[3px] bg-[#0e1013] border border-[#1c1e24] relative overflow-hidden">
          <div className="text-[10px] font-mono text-[#94a3b8] mb-1 flex items-center justify-between">
            <span>Attacker Sandbox Node</span>
            <span className="text-[9px] px-1 py-0.5 rounded-[2px] bg-[#2d1216] text-[#fca5a5] border border-[#7f1d1d] font-mono">
              {evmState.attackerAddress.slice(0, 8)}...
            </span>
          </div>
          <div className="text-lg font-bold font-mono text-white flex items-baseline space-x-2">
            <span>{evmState.attackerBalanceEth.toFixed(2)} ETH</span>
            {fuzzingResult.fundsDrainedEth > 0 && (
              <span className="text-[11px] font-medium text-[#86efac]">
                (+{fuzzingResult.fundsDrainedEth.toFixed(2)} Profit)
              </span>
            )}
          </div>
          <div className="text-[10px] text-[#94a3b8] mt-1 font-mono">
            Action: {fuzzingResult.exploitFeasible ? 'Exploit Trigger Executed' : 'Transactions Reverted'}
          </div>
        </div>

        {/* Fuzzing Stats */}
        <div className="p-3 rounded-[3px] bg-[#0e1013] border border-[#1c1e24]">
          <div className="text-[10px] font-mono text-[#94a3b8] mb-1 flex items-center justify-between">
            <span>Property Fuzzer</span>
            <span className="text-[9px] px-1 py-0.5 rounded-[2px] bg-[#14161b] text-[#cbd5e1] font-mono">
              {fuzzingResult.executionTimeMs}ms
            </span>
          </div>
          <div className="text-lg font-bold font-mono text-[#ededed]">
            {fuzzingResult.sequencesExecuted.toLocaleString()} <span className="text-[10px] text-[#94a3b8] font-normal">runs</span>
          </div>
          <div className="text-[10px] text-[#94a3b8] mt-1 flex items-center justify-between font-mono">
            <span>Coverage: {fuzzingResult.coveragePercent}%</span>
            <span>Violated: {fuzzingResult.invariantsViolated}</span>
          </div>
        </div>
      </div>

      {/* Exploit Summary Banner */}
      <div className="p-2.5 rounded-[3px] bg-[#0c0d10] border border-[#1c1e24] text-[11px] text-[#cbd5e1] mb-3 flex items-start space-x-2">
        <Activity className="w-3.5 h-3.5 text-[#38bdf8] shrink-0 mt-0.5" aria-hidden="true" />
        <div className="leading-relaxed">
          <strong className="text-[#ededed] font-medium">Simulation Verdict: </strong>
          {evmState.exploitSummary}
        </div>
      </div>

      {/* Tab Navigation with WAI-ARIA pattern and keyboard support */}
      <div
        role="tablist"
        aria-label="Fuzzer execution analysis tabs"
        className="flex border-b border-[#1c1f26] mb-3 text-xs font-mono"
      >
        {tabs.map((tab) => {
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              id={`fuzz-tab-${tab.id}`}
              role="tab"
              type="button"
              aria-selected={isSelected}
              aria-controls={`fuzz-panel-${tab.id}`}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => setActiveTab(tab.id)}
              onKeyDown={(e) => handleTabKeyDown(e, tab.id)}
              className={`h-7 px-3 border-b-2 transition-colors cursor-pointer text-[11px] focus:outline-none focus:ring-1 focus:ring-[#3b82f6] ${
                isSelected
                  ? 'border-[#2563eb] text-white font-semibold'
                  : 'border-transparent text-[#94a3b8] hover:text-[#ededed]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Transaction Call Trace */}
      {activeTab === 'trace' && (
        <div
          id="fuzz-panel-trace"
          role="tabpanel"
          aria-labelledby="fuzz-tab-trace"
          tabIndex={0}
          className="overflow-x-auto border border-[#1c1e24] rounded-[2px] focus:outline-none focus:ring-1 focus:ring-[#3b82f6]"
        >
          <table className="w-full text-left text-[11px] font-mono">
            <caption className="sr-only">EVM Transaction Call Trace Simulation Log</caption>
            <thead>
              <tr className="border-b border-[#1c1e24] text-[#94a3b8] bg-[#0a0b0d]">
                <th scope="col" className="p-2">#</th>
                <th scope="col" className="p-2">Caller</th>
                <th scope="col" className="p-2">Action</th>
                <th scope="col" className="p-2">Value (ETH)</th>
                <th scope="col" className="p-2">Gas Used</th>
                <th scope="col" className="p-2">Status</th>
                <th scope="col" className="p-2">Contract Bal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1c1e24]">
              {fuzzingResult.trace.map((step) => {
                const isExploit = step.status === 'EXPLOIT_TRIGGERED';
                const isRevert = step.status === 'REVERTED';

                return (
                  <React.Fragment key={step.stepIndex}>
                    <tr className={`hover:bg-[#14161b] transition-colors ${
                      isExploit ? 'bg-[#1e1013]' : isRevert ? 'bg-[#1c150c]' : 'bg-[#0e1013]'
                    }`}>
                      <td className="p-2 text-[#94a3b8]">{step.stepIndex}</td>
                      <td className="p-2 text-[#cbd5e1]">
                        {step.caller.slice(0, 6)}...{step.caller.slice(-4)}
                      </td>
                      <td className="p-2 font-medium text-[#ededed]">
                        {step.action}
                      </td>
                      <td className="p-2 text-[#cbd5e1]">
                        {step.valueEth > 0 ? `${step.valueEth.toFixed(2)} ETH` : '0'}
                      </td>
                      <td className="p-2 text-[#94a3b8]">
                        {step.gasUsed.toLocaleString()}
                      </td>
                      <td className="p-2">
                        <span className={`px-1.5 py-0.5 rounded-[2px] text-[9px] font-bold ${
                          isExploit
                            ? 'bg-[#2d1216] text-[#fca5a5] border border-[#7f1d1d]'
                            : isRevert
                            ? 'bg-[#241a0d] text-[#fde047] border border-[#78350f]'
                            : 'bg-[#0f281b] text-[#86efac] border border-[#166534]'
                        }`}>
                          {step.status}
                        </span>
                      </td>
                      <td className="p-2 font-bold text-white">
                        {step.balanceAfter.contract.toFixed(2)} ETH
                      </td>
                    </tr>
                    {step.log && (
                      <tr className={`${isExploit ? 'bg-[#1a0e10]' : 'bg-[#0a0b0d]'}`}>
                        <td colSpan={7} className="p-2 pt-0 text-[10px] text-[#94a3b8] font-mono leading-relaxed">
                          <span className="text-[#38bdf8] font-medium mr-1">Trace:</span>
                          {step.log}
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab 2: Formal Invariants */}
      {activeTab === 'invariants' && (
        <div
          id="fuzz-panel-invariants"
          role="tabpanel"
          aria-labelledby="fuzz-tab-invariants"
          className="space-y-2 text-xs"
        >
          <div className="p-2.5 rounded-[2px] bg-[#0e1013] border border-[#1c1e24] text-[#cbd5e1] text-[11px] leading-relaxed mb-2">
            Invariants define formal safety properties that must remain intact across all reachable blockchain states and transaction call sequences.
          </div>

          <div className="space-y-1.5">
            {[
              {
                id: 'inv_reentrancy_state_consistency',
                name: 'State Consistency Before External Calls (Checks-Effects-Interactions)',
                description: 'Internal state mapping balances must be updated before any call{value:} transfers execution control to external untrusted contracts.',
                violated: fuzzingResult.violatedInvariants.some(i => i.includes('reentrancy')),
              },
              {
                id: 'inv_solvency',
                name: 'Vault Solvency Invariant',
                description: 'contract.balance >= sum(deposits). Vault total assets must strictly cover all user deposit obligations.',
                violated: fuzzingResult.violatedInvariants.some(i => i.includes('solvency')),
              },
              {
                id: 'inv_reward_rate_bounded',
                name: 'Bounded Reward Accumulation',
                description: 'Rewards accrued per unit time must never exceed maximum predefined basis points even with zero-elapsed blocks.',
                violated: fuzzingResult.violatedInvariants.some(i => i.includes('reward_rate')),
              },
              {
                id: 'inv_owner_immutability',
                name: 'Admin Slot Integrity',
                description: 'Contract owner pointer in storage slot 0 must not be modifiable without explicit authenticated owner approval.',
                violated: fuzzingResult.violatedInvariants.some(i => i.includes('owner_immutability')),
              },
              {
                id: 'inv_erc4626_share_proportionality',
                name: 'ERC-4626 Non-Zero Share Minting',
                description: 'A non-zero asset deposit must never produce 0 shares due to integer rounding truncation.',
                violated: fuzzingResult.violatedInvariants.some(i => i.includes('share_proportionality')),
              },
            ].map((inv) => (
              <div
                key={inv.id}
                className={`p-2.5 rounded-[2px] border flex items-start justify-between gap-3 ${
                  inv.violated
                    ? 'bg-[#1a0e10] border-[#381a1e] text-[#fca5a5]'
                    : 'bg-[#0e1013] border-[#1c1e24] text-[#cbd5e1]'
                }`}
              >
                <div>
                  <div className="text-xs font-medium flex items-center space-x-2">
                    <span className="text-[#ededed]">{inv.name}</span>
                    <span className="font-mono text-[10px] text-[#94a3b8]">({inv.id})</span>
                  </div>
                  <p className="text-[10px] text-[#94a3b8] mt-0.5 leading-relaxed">
                    {inv.description}
                  </p>
                </div>
                <div className="shrink-0 font-mono text-[10px]">
                  {inv.violated ? (
                    <span className="px-1.5 py-0.5 rounded-[2px] bg-[#2d1216] text-[#fca5a5] border border-[#7f1d1d] font-medium flex items-center gap-1">
                      <XCircle className="w-3 h-3 text-[#f87171]" aria-hidden="true" />
                      <span>VIOLATED</span>
                    </span>
                  ) : (
                    <span className="px-1.5 py-0.5 rounded-[2px] bg-[#0f281b] text-[#86efac] border border-[#166534] font-medium flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3 text-[#22c55e]" aria-hidden="true" />
                      <span>PASSED</span>
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 3: EVM Storage Slots */}
      {activeTab === 'storage' && (
        <div
          id="fuzz-panel-storage"
          role="tabpanel"
          aria-labelledby="fuzz-tab-storage"
          tabIndex={0}
          className="p-2.5 bg-[#0a0b0d] rounded-[2px] border border-[#1c1e24] font-mono text-xs focus:outline-none focus:ring-1 focus:ring-[#3b82f6]"
        >
          <div className="text-[#94a3b8] text-[10px] mb-2 uppercase tracking-wider">
            EVM Storage Slot Snapshot (Sandbox Block #1948205):
          </div>
          <div className="space-y-1 text-[11px]">
            {Object.entries(evmState.storageSlots).map(([slot, value]) => (
              <div key={slot} className="p-1.5 rounded-[2px] bg-[#0e1013] border border-[#1c1e24] flex items-center justify-between">
                <span className="text-[#38bdf8]">{slot.slice(0, 18)}...</span>
                <span className="text-[#cbd5e1]">{value}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
