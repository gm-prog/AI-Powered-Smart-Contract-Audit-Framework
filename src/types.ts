export type Severity = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'GAS' | 'INFO';

export interface Vulnerability {
  id: string;
  title: string;
  severity: Severity;
  swcId: string;
  cwe: string;
  line: number;
  endLine?: number;
  snippet?: string;
  detector: 'static-ast' | 'neural-classifier' | 'property-fuzzer' | 'evm-exploit';
  confidence: number; // 0 to 1
  description: string;
  exploitScenario: string;
  remediation: string;
  pocSnippet?: string;
}

export interface FuzzingTraceStep {
  stepIndex: number;
  caller: string;
  action: string;
  calldata: string;
  valueEth: number;
  gasUsed: number;
  status: 'SUCCESS' | 'REVERTED' | 'EXPLOIT_TRIGGERED';
  balanceAfter: {
    contract: number;
    attacker: number;
  };
  log?: string;
}

export interface FuzzingResult {
  invariantsTested: number;
  invariantsViolated: number;
  sequencesExecuted: number;
  coveragePercent: number;
  executionTimeMs: number;
  violatedInvariants: string[];
  trace: FuzzingTraceStep[];
  exploitFeasible: boolean;
  fundsDrainedEth: number;
}

export interface VirtualEvmState {
  blockNumber: number;
  gasLimit: number;
  contractAddress: string;
  contractBalanceEth: number;
  attackerAddress: string;
  attackerBalanceEth: number;
  ownerAddress: string;
  storageSlots: Record<string, string>;
  exploitStatus: 'NOT_ATTEMPTED' | 'EXPLOIT_CONFIRMED' | 'SAFE_REVERTED' | 'TIMEOUT';
  exploitSummary: string;
}

export interface AstMetrics {
  contractName: string;
  solidityVersion: string;
  totalLines: number;
  functionCount: number;
  stateVarCount: number;
  hasAssembly: boolean;
  hasDelegateCall: boolean;
  hasExternalCalls: boolean;
  hasFallbackReceive: boolean;
  inheritanceDepth: number;
  cyclomaticComplexity: number;
  obfuscationScore: number; // 0 to 100
  obfuscationPatternsFound: string[];
}

export interface AuditReport {
  id: string;
  contractName: string;
  timestamp: string;
  durationMs: number;
  sourceCode: string;
  remediatedCode: string;
  summary: string;
  aiModelUsed: string;
  securityScore: number; // 0 to 100
  vulnerabilities: Vulnerability[];
  astMetrics: AstMetrics;
  fuzzingResult: FuzzingResult;
  evmState: VirtualEvmState;
  remediationDiff: {
    original: string;
    patched: string;
    explanation: string;
  };
  benchmarkComparison: {
    staticDetectionRate: number;
    fuzzerDetectionRate: number;
    kimiHybridRate: number;
    falseNegativeReduction: number;
  };
}

export interface SampleContract {
  id: string;
  name: string;
  category: 'Adversarial Obfuscation' | 'DeFi Flash-Exploit' | 'Logic Bomb / Backdoor' | 'Reentrancy Variation' | 'Access Control & Storage' | 'Safe Reference';
  difficulty: 'Elementary' | 'Intermediate' | 'Hard' | 'Extreme Zero-Day';
  description: string;
  tags: string[];
  hiddenFlawHint: string;
  code: string;
}

export interface ObfuscationConfig {
  deadCodeInjection: boolean;
  variableNameScrambling: boolean;
  misleadingComments: boolean;
  inheritanceFlattening: boolean;
  opaquePredicates: boolean;
}

export type SecurityDefenseStatus = 'PASS' | 'DEFENDED' | 'ACTIVE' | 'TESTING' | 'FAILED';

export interface SecurityCheckItem {
  id: number;
  title: string;
  category: 'Access Control & RLS' | 'Data Protection & Secrets' | 'Network & Rate Limiting' | 'Input & Injection Defenses' | 'Server Logic & Hardening' | 'Red-Team & Penetration';
  description: string;
  status: SecurityDefenseStatus;
  attackVector: string;
  simulatedPayload: string;
  defenseMechanism: string;
  httpStatusExpected: number;
  testEndpoint: string;
  details?: string;
}

export interface AttackSimulationReport {
  timestamp: string;
  totalAttacksTested: number;
  defendedCount: number;
  failedCount: number;
  hardeningScore: number; // 0-100
  results: SecurityCheckItem[];
  logEntries: string[];
}
