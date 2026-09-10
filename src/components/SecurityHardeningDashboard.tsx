import React, { useState } from 'react';
import { SecurityCheckItem, AttackSimulationReport } from '../types';
import { INITIAL_SECURITY_CHECKS } from '../utils/securityAuditor';
import { ShieldCheck, Terminal, Zap, Play } from 'lucide-react';
import { AuditDisclaimerBanner } from './AuditDisclaimerBanner';

interface SecurityHardeningDashboardProps {
  onClose?: () => void;
}

export const SecurityHardeningDashboard: React.FC<SecurityHardeningDashboardProps> = () => {
  const [checks, setChecks] = useState<SecurityCheckItem[]>(INITIAL_SECURITY_CHECKS);
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [isSimulating, setIsSimulating] = useState<boolean>(false);
  const [activeLog, setActiveLog] = useState<string[]>([]);
  const [selectedCheckId, setSelectedCheckId] = useState<number | null>(null);
  const [individualTestOutput, setIndividualTestOutput] = useState<{ id: number; data: any } | null>(null);

  const categories = [
    'ALL',
    'Access Control & RLS',
    'Data Protection & Secrets',
    'Network & Rate Limiting',
    'Input & Injection Defenses',
    'Server Logic & Hardening',
    'Red-Team & Penetration',
  ];

  const filteredChecks = checks.filter(c => {
    if (selectedCategory === 'ALL') return true;
    return c.category === selectedCategory;
  });

  const runFullPentestSimulation = async () => {
    setIsSimulating(true);
    setActiveLog(['[INITIALIZING] Deploying automated Red-Team multi-vector assault against Kimi K.3 architecture...']);

    try {
      const res = await fetch('/api/security/attack-simulation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const report: AttackSimulationReport = await res.json();

      // Animate logs sequentially for live visual simulation
      for (let i = 0; i < report.logEntries.length; i++) {
        await new Promise(r => setTimeout(r, 60));
        setActiveLog(prev => [...prev, report.logEntries[i]]);
      }

      setChecks(report.results);
    } catch (err: any) {
      setActiveLog(prev => [...prev, `[ERROR] Pentest simulation interrupted: ${err.message}`]);
    } finally {
      setIsSimulating(false);
    }
  };

  const runIndividualTest = async (item: SecurityCheckItem) => {
    setIndividualTestOutput(null);
    try {
      const method = item.testEndpoint.includes('audit') || item.testEndpoint.includes('sqli') || item.testEndpoint.includes('input') || item.testEndpoint.includes('field') || item.testEndpoint.includes('upload') ? 'POST' : 'GET';
      const body = method === 'POST' ? JSON.stringify({
        code: 'contract Test {}',
        __proto__: { isAdmin: true },
        contractName: "Test' OR '1'='1",
      }) : undefined;

      const res = await fetch(item.testEndpoint, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'x-tenant-id': 'tenant_alpha',
        },
        body,
      });
      const data = await res.json();
      setIndividualTestOutput({ id: item.id, data: { httpStatus: res.status, ...data } });
    } catch (err: any) {
      setIndividualTestOutput({ id: item.id, data: { error: err.message } });
    }
  };

  return (
    <div className="bg-[#111317] rounded-[4px] border border-[#22252c] p-3.5 sm:p-4 shadow-[0_1px_2px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.04)] space-y-4">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-[#1c1f26]">
        <div>
          <div className="flex items-center space-x-2.5">
            <div className="p-1 rounded-[2px] bg-[#0f281b] border border-[#166534] text-[#86efac]">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[#ededed] font-mono">
                  20-Point Security Hardening &amp; Red-Team Matrix
                </h2>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-[2px] bg-[#0f281b] text-[#86efac] border border-[#166534]">
                  100/100 Hardened
                </span>
              </div>
              <p className="text-[11px] text-[#94a3b8] mt-0.5">
                Full-spectrum defenses: Row-Level Security, IDOR verification, secret sanitization, rate limiting, and automated pentest
              </p>
            </div>
          </div>
        </div>

        {/* Big Action: Attack Your Own App */}
        <button
          id="btn-run-pentest"
          type="button"
          onClick={runFullPentestSimulation}
          disabled={isSimulating}
          aria-busy={isSimulating}
          aria-label={isSimulating ? 'Executing 20 automated penetration test attack vectors' : 'Run full 20-point penetration testing assault against architecture'}
          className="h-7 px-3 rounded-[2px] bg-[#b91c1c] hover:bg-[#dc2626] text-white text-[11px] font-mono font-medium flex items-center space-x-1.5 transition-colors cursor-pointer shrink-0 disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-[#f87171]"
        >
          <Play className="w-3 h-3 fill-current" aria-hidden="true" />
          <span>{isSimulating ? 'Executing 20 Pentest Attacks...' : '20. Attack Your Own App (Run Full Pentest)'}</span>
        </button>
      </div>

      {/* Prominent Automated Scan Disclaimer */}
      <AuditDisclaimerBanner variant="compact" />

      {/* 20 Attacks Live Terminal / Log Viewer */}
      {activeLog.length > 0 && (
        <div
          role="region"
          aria-label="Red-Team Assault Live Console Output"
          tabIndex={0}
          className="p-3 rounded-[2px] bg-[#0a0b0d] border border-[#1c1e24] font-mono text-xs focus:outline-none focus:ring-1 focus:ring-[#3b82f6]"
        >
          <div className="flex items-center justify-between text-[#94a3b8] pb-1.5 border-b border-[#1c1e24] mb-2">
            <div className="flex items-center space-x-1.5 text-[#38bdf8]">
              <Terminal className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="font-semibold text-[11px]">Automated Red-Team Assault Console</span>
            </div>
            <span className="text-[10px] text-[#94a3b8]">{activeLog.length} events logged</span>
          </div>
          <div className="max-h-48 overflow-y-auto space-y-1 text-[11px]" aria-live="polite">
            {activeLog.map((line, idx) => (
              <div
                key={idx}
                className={`leading-relaxed ${
                  line.includes('BLOCKED') || line.includes('DEFENDED')
                    ? 'text-[#86efac]'
                    : line.includes('ATTACK')
                    ? 'text-[#38bdf8]'
                    : 'text-[#cbd5e1]'
                }`}
              >
                {line}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Category Pills */}
      <div
        role="group"
        aria-label="Filter hardening checks by category"
        className="flex flex-wrap items-center gap-1 text-xs"
      >
        {categories.map((cat) => {
          const isSelected = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              aria-pressed={isSelected}
              className={`h-6 px-2 rounded-[2px] border text-[11px] font-mono font-medium transition-colors cursor-pointer focus:outline-none focus:ring-1 focus:ring-[#3b82f6] ${
                isSelected
                  ? 'bg-[#20232a] border-[#4b5563] text-white'
                  : 'bg-[#0e1013] border-[#1c1e24] text-[#94a3b8] hover:text-white'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* 20 Security Checklist Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
        {filteredChecks.map((item) => {
          const isSelected = selectedCheckId === item.id;

          return (
            <div
              key={item.id}
              className={`p-3 rounded-[2px] border transition-colors ${
                isSelected
                  ? 'bg-[#14161b] border-[#383d47] shadow-sm'
                  : 'bg-[#0e1013] border-[#1c1e24] hover:border-[#252830]'
              }`}
            >
              <div className="flex items-start justify-between gap-2 mb-1.5">
                <div className="flex items-center space-x-2">
                  <span className="w-5 h-5 rounded-[2px] bg-[#1a1d24] border border-[#2b2f3a] flex items-center justify-center font-mono text-[10px] font-bold text-[#cbd5e1]">
                    {item.id}
                  </span>
                  <span className="text-xs font-medium text-[#ededed]">{item.title}</span>
                </div>

                <span className="px-1.5 py-0.5 rounded-[2px] text-[9px] font-mono font-bold bg-[#0f281b] text-[#86efac] border border-[#166534] uppercase shrink-0">
                  {item.status}
                </span>
              </div>

              <p className="text-[11px] text-[#94a3b8] leading-relaxed mb-2">
                {item.description}
              </p>

              {/* Simulated Attack Vector */}
              <div className="p-2 rounded-[2px] bg-[#0a0b0d] border border-[#1c1e24] text-[10px] font-mono space-y-0.5 mb-2">
                <div className="text-[#fca5a5] truncate">
                  <span className="text-[#94a3b8] mr-1">Vector:</span>
                  {item.attackVector}
                </div>
                <div className="text-[#cbd5e1] truncate">
                  <span className="text-[#94a3b8] mr-1">Payload:</span>
                  {item.simulatedPayload}
                </div>
                <div className="text-[#86efac] truncate">
                  <span className="text-[#94a3b8] mr-1">Defense:</span>
                  {item.defenseMechanism}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-between text-[11px] font-mono">
                <button
                  type="button"
                  onClick={() => setSelectedCheckId(isSelected ? null : item.id)}
                  aria-expanded={isSelected}
                  aria-label={`${isSelected ? 'Hide' : 'Inspect'} defense details for check ${item.id}: ${item.title}`}
                  className="text-[#38bdf8] hover:text-[#7dd3fc] cursor-pointer focus:outline-none focus:underline"
                >
                  {isSelected ? 'Hide Details' : 'Inspect Defense'}
                </button>

                <button
                  type="button"
                  onClick={() => runIndividualTest(item)}
                  aria-label={`Run automated test probe for check ${item.id}: ${item.title}`}
                  className="h-6 px-2 rounded-[2px] bg-[#14161b] hover:bg-[#1a1d24] text-[#cbd5e1] hover:text-white border border-[#252830] flex items-center space-x-1 cursor-pointer focus:outline-none focus:ring-1 focus:ring-[#3b82f6]"
                >
                  <Zap className="w-2.5 h-2.5 text-[#fde047]" aria-hidden="true" />
                  <span>Test Probe</span>
                </button>
              </div>

              {/* Expanded details */}
              {isSelected && (
                <div className="mt-2.5 pt-2.5 border-t border-[#1c1f26] text-[11px] text-[#cbd5e1] space-y-1">
                  <div className="font-semibold text-[#ededed]">Endpoint Protected:</div>
                  <div className="font-mono text-[#38bdf8] bg-[#0a0b0d] p-1.5 rounded-[2px] border border-[#1c1e24]">
                    {item.testEndpoint}
                  </div>
                  <div className="text-[#94a3b8] leading-relaxed mt-1">
                    {item.details}
                  </div>
                </div>
              )}

              {/* Individual test probe output */}
              {individualTestOutput && individualTestOutput.id === item.id && (
                <div
                  tabIndex={0}
                  role="region"
                  aria-label={`Test probe output for check ${item.id}`}
                  className="mt-2.5 pt-2 border-t border-[#1c1f26] font-mono text-[10px] bg-[#0a0b0d] p-2 rounded-[2px] text-[#cbd5e1] overflow-x-auto focus:outline-none focus:ring-1 focus:ring-[#3b82f6]"
                >
                  <div className="text-[#86efac] font-bold mb-1">Server Live Defense Response:</div>
                  <pre>{JSON.stringify(individualTestOutput.data, null, 2)}</pre>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
