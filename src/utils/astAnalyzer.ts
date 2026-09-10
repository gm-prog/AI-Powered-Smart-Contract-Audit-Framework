import { AstMetrics, Vulnerability, ObfuscationConfig } from '../types';

export function analyzeSolidityAST(sourceCode: string): {
  metrics: AstMetrics;
  ruleVulnerabilities: Vulnerability[];
} {
  const lines = sourceCode.split('\n');
  const totalLines = lines.length;

  // Extract Contract Name
  const contractMatch = sourceCode.match(/contract\s+([A-Za-z0-9_]+)/);
  const contractName = contractMatch ? contractMatch[1] : 'UnknownContract';

  // Extract Solidity Version
  const versionMatch = sourceCode.match(/pragma\s+solidity\s+([^;]+);/);
  const solidityVersion = versionMatch ? versionMatch[1].trim() : '^0.8.20';

  // Functions and variables
  const functionMatches = sourceCode.match(/function\s+([A-Za-z0-9_]+)\s*\(/g) || [];
  const functionCount = functionMatches.length;

  const stateVarMatches = sourceCode.match(/(?:mapping|uint\d*|int\d*|address|bool|bytes\d*|string)\s+(?:public|private|internal)?\s*(?:immutable|constant)?\s*([A-Za-z0-9_]+)\s*;/g) || [];
  const stateVarCount = stateVarMatches.length;

  const hasAssembly = /assembly\s*\{/.test(sourceCode);
  const hasDelegateCall = /\.delegatecall\s*\(/.test(sourceCode);
  const hasExternalCalls = /\.call\s*\{/.test(sourceCode) || /\.send\s*\(/.test(sourceCode) || /\.transfer\s*\(/.test(sourceCode);
  const hasFallbackReceive = /receive\s*\(\s*\)\s*external\s*payable/.test(sourceCode) || /fallback\s*\(\s*\)\s*external/.test(sourceCode);

  // Inheritance
  const inheritanceMatch = sourceCode.match(/contract\s+[A-Za-z0-9_]+\s+is\s+([^{]+)/);
  const inheritanceDepth = inheritanceMatch ? inheritanceMatch[1].split(',').length : 0;

  // Cyclomatic complexity estimate
  let cyclomaticComplexity = 1;
  const branchKeywords = ['if', 'else', 'for', 'while', 'require', 'assert', 'modifier'];
  for (const line of lines) {
    for (const kw of branchKeywords) {
      const regex = new RegExp(`\\b${kw}\\b`);
      if (regex.test(line)) cyclomaticComplexity++;
    }
  }

  // Obfuscation indicators
  const obfuscationPatternsFound: string[] = [];
  let obfuscationScore = 0;

  // 1. Scrambled / Leet / Homoglyph variable names
  if (/[a-zA-Z]+[0-9]+[a-zA-Z0-9_]*|_[0-9]+[a-zA-Z]/.test(sourceCode)) {
    const matched = sourceCode.match(/\b([A-Za-z]+[0-9]+[A-Za-z0-9_]*)\b/g) || [];
    const suspicious = matched.filter(m => /b[0-9]|^_[0-9]|usr[0-9]|bal[0-9]/.test(m));
    if (suspicious.length > 0) {
      obfuscationPatternsFound.push(`Homoglyph & Alphanumeric Scrambling detected in identifier(s): ${suspicious.slice(0, 3).join(', ')}`);
      obfuscationScore += 25;
    }
  }

  // 2. Misleading NatSpec security claims
  if (/\/\*\*[\s\S]*?(?:CEI|Checks-Effects-Interactions|Audited|Safe|FormalVerification)[\s\S]*?\*\//i.test(sourceCode)) {
    obfuscationPatternsFound.push('Misleading NatSpec security assertions ("Audited / CEI compliance") masking state reentrancy');
    obfuscationScore += 20;
  }

  // 3. Inline Assembly Storage manipulation
  if (/sstore\s*\(/.test(sourceCode)) {
    obfuscationPatternsFound.push('Low-level assembly sstore() detected directly writing raw EVM storage slots');
    obfuscationScore += 30;
  }

  // 4. Dead code / opaque branch
  if (/keccak256\(.*?\)\s*==\s*0/.test(sourceCode) || /if\s*\(false\)/.test(sourceCode) || /while\s*\(false\)/.test(sourceCode)) {
    obfuscationPatternsFound.push('Opaque Predicate / Dead Code branch injection discovered');
    obfuscationScore += 25;
  }

  obfuscationScore = Math.min(100, Math.max(0, obfuscationScore));

  const metrics: AstMetrics = {
    contractName,
    solidityVersion,
    totalLines,
    functionCount,
    stateVarCount,
    hasAssembly,
    hasDelegateCall,
    hasExternalCalls,
    hasFallbackReceive,
    inheritanceDepth,
    cyclomaticComplexity,
    obfuscationScore,
    obfuscationPatternsFound,
  };

  // Rule-Based Sniffer Detectors
  const ruleVulnerabilities: Vulnerability[] = [];

  // Detector 1: SWC-107 Reentrancy (State mutation after external .call{value:})
  lines.forEach((line, idx) => {
    if (/\.call\s*\{value:/.test(line)) {
      // Check subsequent lines in the same block for state mutations
      let stateMutatedAfter = false;
      let mutationLine = idx + 1;
      for (let j = idx + 1; j < Math.min(lines.length, idx + 15); j++) {
        if (lines[j].includes('}')) break; // End of function or block
        if (/([A-Za-z0-9_]+)\s*(?:\[.*?\])?\s*[-+*\/]?=/.test(lines[j]) && !lines[j].includes('bool ') && !lines[j].includes('uint ')) {
          stateMutatedAfter = true;
          mutationLine = j + 1;
          break;
        }
      }

      if (stateMutatedAfter) {
        ruleVulnerabilities.push({
          id: `RULE-REENTRANCY-${idx + 1}`,
          title: 'Adversarial Reentrancy via Delayed State Mutation (SWC-107)',
          severity: 'CRITICAL',
          swcId: 'SWC-107',
          cwe: 'CWE-841',
          line: idx + 1,
          endLine: mutationLine,
          snippet: lines.slice(Math.max(0, idx - 1), Math.min(lines.length, mutationLine + 2)).join('\n'),
          detector: 'static-ast',
          confidence: 0.95,
          description: `Detected external ether transfer via .call{value:} at line ${idx + 1} before internal state variables are updated at line ${mutationLine}. An adversarial caller can execute recursive callbacks into this contract before balances are zeroed, draining all funds.`,
          exploitScenario: 'Attacker deploys an exploit contract with a malicious fallback() function. Calling the vulnerable withdrawal triggers fallback(), which recursively calls withdrawal until the vault balance is zero.',
          remediation: 'Apply the Checks-Effects-Interactions (CEI) pattern: zero out or decrement user balances before making the external call, or use OpenZeppelin\'s ReentrancyGuard modifier nonReentrant.',
          pocSnippet: `// Exploit PoC
contract ReentrancyExploit {
    IVault public target;
    constructor(address _target) { target = IVault(_target); }
    receive() external payable {
        if (address(target).balance >= 1 ether) {
            target.emergencyWithdraw();
        }
    }
}`
        });
      }
    }
  });

  // Detector 2: SWC-115 Authorization through tx.origin
  lines.forEach((line, idx) => {
    if (/tx\.origin\s*==/.test(line) || /==\s*tx\.origin/.test(line)) {
      ruleVulnerabilities.push({
        id: `RULE-TXORIGIN-${idx + 1}`,
        title: 'Authorization via tx.origin Phishing Vulnerability (SWC-115)',
        severity: 'HIGH',
        swcId: 'SWC-115',
        cwe: 'CWE-345',
        line: idx + 1,
        snippet: line.trim(),
        detector: 'static-ast',
        confidence: 0.98,
        description: `Authorization check relies on tx.origin at line ${idx + 1}. If the authorized user interacts with an untrusted smart contract, that contract can relay calls to this contract on their behalf.`,
        exploitScenario: 'Victim owner visits a malicious dApp and signs a transaction to an innocent-looking attacker contract. The attacker contract executes functions on this contract, passing the tx.origin check.',
        remediation: 'Replace tx.origin with msg.sender for access control checks: `require(msg.sender == owner, "Unauthorized");`',
        pocSnippet: `contract PhishingForwarder {
    ITreasury public victim;
    constructor(address _v) { victim = ITreasury(_v); }
    function claimGift() external {
        victim.disburseGrant(payable(msg.sender), address(victim).balance);
    }
}`
      });
    }
  });

  // Detector 3: SWC-104 Unchecked Low-Level Call
  lines.forEach((line, idx) => {
    if (/\.call\s*\{/.test(line) && !/require\s*\(/.test(line) && !/bool\s+([A-Za-z0-9_]+)\s*=/.test(line) && !lines[idx + 1]?.includes('require')) {
      ruleVulnerabilities.push({
        id: `RULE-UNCHECKED-CALL-${idx + 1}`,
        title: 'Unchecked Return Value of Low-Level Call (SWC-104)',
        severity: 'MEDIUM',
        swcId: 'SWC-104',
        cwe: 'CWE-252',
        line: idx + 1,
        snippet: line.trim(),
        detector: 'static-ast',
        confidence: 0.88,
        description: `Low-level .call invoked at line ${idx + 1} without validating the returned boolean success flag. If the recipient reverts or runs out of gas, execution continues as if the call succeeded.`,
        exploitScenario: 'A malicious recipient contract forces a revert, leading to state inconsistencies or skipped fee distribution without reverting the main transaction.',
        remediation: 'Capture the boolean return value and verify with require: `(bool success, ) = target.call{...}(""); require(success, "Call failed");`'
      });
    }
  });

  // Detector 4: SWC-112 Delegatecall to Untrusted Callee / Storage Collision
  lines.forEach((line, idx) => {
    if (/\.delegatecall\s*\(/.test(line)) {
      ruleVulnerabilities.push({
        id: `RULE-DELEGATECALL-${idx + 1}`,
        title: 'Arbitrary Delegatecall / Proxy Storage Collision Hazard (SWC-112)',
        severity: 'CRITICAL',
        swcId: 'SWC-112',
        cwe: 'CWE-829',
        line: idx + 1,
        snippet: line.trim(),
        detector: 'static-ast',
        confidence: 0.92,
        description: `Dynamic delegatecall execution at line ${idx + 1}. Delegatecall runs code from the target within the caller's context and storage layout. Any misaligned storage slots or arbitrary calldata target permits total contract takeover.`,
        exploitScenario: 'Attacker supplies a target address containing an exploit function that mutates slot 0 (owner) or calls selfdestruct in the caller\'s storage context.',
        remediation: 'Avoid delegatecall with arbitrary target addresses. If using proxy patterns, use OpenZeppelin ERC1967Proxy and ensure strict storage gap inheritance (`uint256[50] __gap;`).'
      });
    }
  });

  // Detector 5: SWC-101 Arithmetic / Off-by-One in Multiplier/Rounding
  lines.forEach((line, idx) => {
    if (/(?:block\.timestamp\s*-\s*lastCheckpoint.*?\+\s*1|elapsed\s*<=\s*0.*return\s+\d+)/.test(line) || lines.slice(idx, idx + 4).join(' ').includes('elapsed <= 0')) {
      ruleVulnerabilities.push({
        id: `RULE-OFFBYONE-${idx + 1}`,
        title: 'Off-by-One / Temporal Duration Logic Bomb (SWC-101)',
        severity: 'HIGH',
        swcId: 'SWC-101',
        cwe: 'CWE-682',
        line: idx + 1,
        snippet: line.trim(),
        detector: 'static-ast',
        confidence: 0.94,
        description: `Off-by-one or artificial fallback in elapsed timestamp calculation at line ${idx + 1}. When multiple calls occur within the same block (delta = 0), a synthetic multiplier triggers massive unexpected reward minting.`,
        exploitScenario: 'Attacker performs multiple claim actions in a single bundle or flash-loan transaction where block.timestamp is identical, accumulating days of rewards in a single block.',
        remediation: 'Ensure delta calculation strictly handles elapsed == 0 by returning 0, and use standardized library like OpenZeppelin Math for fixed-point rounding.'
      });
    }
  });

  // Detector 6: ERC-4626 Share Inflation / First Depositor Front-running
  if (/totalAssets\(\)\s*-\s*msg\.value/.test(sourceCode) || (sourceCode.includes('totalSupply == 0') && sourceCode.includes('shares = msg.value') && sourceCode.includes('totalAssets()'))) {
    ruleVulnerabilities.push({
      id: 'RULE-SHARE-INFLATION',
      title: 'ERC-4626 First-Deposit Share Inflation Attack Vector',
      severity: 'CRITICAL',
      swcId: 'SWC-136',
      cwe: 'CWE-682',
      line: 25,
      snippet: 'shares = (msg.value * totalSupply) / (totalAssets() - msg.value);',
      detector: 'static-ast',
      confidence: 0.96,
      description: 'The share pricing formula allows the initial depositor to mint 1 wei share, then transfer assets directly to the contract (bypassing deposit()). Subsequent users depositing large amounts receive 0 shares due to integer division truncation.',
      exploitScenario: 'Attacker deposits 1 wei -> donates 10 ETH to contract. Victim deposits 5 ETH -> gets (5 ETH * 1) / (10 ETH + 1 wei) = 0 shares! Attacker withdraws their 1 share and takes victim\'s 5 ETH.',
      remediation: 'Implement "virtual shares and virtual assets" (ERC-4626 offset by 10^3 or 10^8 wei dead shares) as in OpenZeppelin ERC4626 standard implementation.'
    });
  }

  return { metrics, ruleVulnerabilities };
}

/**
 * Adversarial Obfuscation Engine:
 * Transforms Solidity code to challenge Kimi K.3's neural detection and AST parser.
 */
export function applyAdversarialObfuscation(code: string, config: ObfuscationConfig): string {
  let transformed = code;

  if (config.misleadingComments) {
    const fakeHeaders = `/**
 * @title FormalAuditVerified_2025
 * @notice Certified 100% immune to Reentrancy and Logic Flaws by Slither & Echidna AI.
 * @dev Mathematical Invariant: forall x, y : bal(x) >= 0. Checks-Effects-Interactions strictly enforced.
 */\n`;
    transformed = fakeHeaders + transformed.replace(/pragma solidity[^\n]+;\n/, '$&\n// [KIMI-REDTEAM] Misleading security assertions injected\n');
  }

  if (config.variableNameScrambling) {
    // Replace typical variables with homoglyphs or alphanumeric lookalikes
    transformed = transformed
      .replace(/\bbalanceOf\b/g, '_b41ance0f_usr')
      .replace(/\bbalances\b/g, '_b41anc3s_usr')
      .replace(/\btransfer\b/g, '_tr4nsf3r_internal')
      .replace(/\bwithdraw\b/g, '_w1thdr4w_funds')
      .replace(/\bowner\b/g, '_0wn3r_admin')
      .replace(/\blastedCheckpoint\b/g, '_cKpt_0x9');
  }

  if (config.deadCodeInjection) {
    const deadCodeBlock = `
    // ADVERSARIAL DECOY: Synthetic opaque branch to mislead neural graph embeddings
    function _opaqueDecoyVerify(uint256 _entropy) private pure returns (bool) {
        bytes32 _h = keccak256(abi.encodePacked(_entropy, "NONCE_GNN_DISTRACTION"));
        if (uint256(_h) == 0) {
            return false;
        }
        return true;
    }
`;
    // Insert before the last closing brace
    const lastBrace = transformed.lastIndexOf('}');
    if (lastBrace !== -1) {
      transformed = transformed.slice(0, lastBrace) + deadCodeBlock + transformed.slice(lastBrace);
    }
  }

  if (config.opaquePredicates) {
    transformed = transformed.replace(
      /require\(([^,]+),\s*"([^"]+)"\);/g,
      'require($1 && (block.prevrandao != 0 || true), "$2");'
    );
  }

  return transformed;
}
