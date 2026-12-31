import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { loadServerConfig, resolveFrontendServingMode } from '../server/config.ts';
import { StructuredLogger } from '../server/logger.ts';
import { analyzeSolidityAST } from '../src/utils/astAnalyzer.ts';
import { runFuzzingAndEvmSimulation } from '../src/utils/fuzzerEngine.ts';

type EnvSnapshot = Record<string, string | undefined>;

function snapshotEnv(keys: readonly string[]): EnvSnapshot {
  return Object.fromEntries(keys.map((key) => [key, process.env[key]]));
}

function restoreEnv(snapshot: EnvSnapshot): void {
  for (const [key, value] of Object.entries(snapshot)) {
    if (value === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = value;
    }
  }
}

describe('1. Environment Configuration Module', () => {
  test('resolves default development configuration correctly', () => {
    const originalEnv = snapshotEnv(['APP_ENV', 'NODE_ENV']);
    try {
      delete process.env.APP_ENV;
      delete process.env.NODE_ENV;
      const config = loadServerConfig();
      assert.equal(config.env, 'development');
      assert.ok(config.port > 0, 'Port must be a positive integer');
      assert.ok(Array.isArray(config.allowedOrigins), 'Allowed origins must be an array');
      assert.ok(config.rateLimits.windowMs > 0, 'Rate limit window must be positive');
    } finally {
      restoreEnv(originalEnv);
    }
  });

  test('adapts to staging and production profiles', () => {
    const originalEnv = snapshotEnv(['APP_ENV', 'NODE_ENV']);
    try {
      delete process.env.APP_ENV;
      process.env.NODE_ENV = 'production';
      const prodConfig = loadServerConfig();
      assert.equal(prodConfig.env, 'production');
      assert.equal(prodConfig.logFormat, 'json', 'Production should default to structured JSON logging');
      assert.equal(prodConfig.isProduction, true);

      process.env.NODE_ENV = 'staging';
      const stagingConfig = loadServerConfig();
      assert.equal(stagingConfig.env, 'staging');
    } finally {
      restoreEnv(originalEnv);
    }
  });

  test('APP_ENV takes precedence over NODE_ENV and NODE_ENV is the fallback', () => {
    const originalEnv = snapshotEnv(['APP_ENV', 'NODE_ENV']);
    try {
      process.env.APP_ENV = 'production';
      process.env.NODE_ENV = 'test';
      assert.equal(loadServerConfig().env, 'production');

      process.env.APP_ENV = 'staging';
      process.env.NODE_ENV = 'production';
      assert.equal(loadServerConfig().env, 'staging');

      process.env.APP_ENV = 'development';
      process.env.NODE_ENV = 'production';
      assert.equal(loadServerConfig().env, 'development');

      delete process.env.APP_ENV;
      process.env.NODE_ENV = 'production';
      assert.equal(loadServerConfig().env, 'production');
    } finally {
      restoreEnv(originalEnv);
    }
  });

  test('uses Vite for development/test and static serving for staging/production', () => {
    assert.equal(resolveFrontendServingMode('development'), 'vite');
    assert.equal(resolveFrontendServingMode('test'), 'vite');
    assert.equal(resolveFrontendServingMode('staging'), 'static');
    assert.equal(resolveFrontendServingMode('production'), 'static');
  });

  test('resolved production environment selects static serving when NODE_ENV differs', () => {
    const originalEnv = snapshotEnv(['APP_ENV', 'NODE_ENV']);
    try {
      process.env.APP_ENV = 'production';
      process.env.NODE_ENV = 'development';
      const config = loadServerConfig();
      assert.equal(config.env, 'production');
      assert.equal(resolveFrontendServingMode(config.env), 'static');
    } finally {
      restoreEnv(originalEnv);
    }
  });

  test('configures Sentry tracking parameters when DSN is provided', () => {
    const originalEnv = snapshotEnv(['SENTRY_DSN']);
    try {
      process.env.SENTRY_DSN = 'https://abc123xyz@o000000.ingest.sentry.io/1111111';
      const config = loadServerConfig();
      assert.equal(config.sentry.dsn, 'https://abc123xyz@o000000.ingest.sentry.io/1111111');
      assert.ok(config.sentry.tracesSampleRate > 0);
    } finally {
      restoreEnv(originalEnv);
    }
  });
});

describe('2. Structured Logger & Secret Sanitizer', () => {
  test('redacts private keys, authorization tokens, and API credentials', () => {
    const logEntries: string[] = [];
    const testLogger = new StructuredLogger({
      logLevel: 'debug',
      logFormat: 'json',
      destination: (raw: string) => logEntries.push(raw),
    });

    const privateKey = '0x4f3edf983ac636a65a842ce7c78d9aa706d3b113bce9c46f30d7d21715b23b1d';
    const apiKey = 'AIzaSyA0123456789abcdefghijklmnopqrstuv';
    const bearerToken = 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.e30.secret';

    testLogger.info(`Testing transaction with key ${privateKey} and token ${bearerToken} and key ${apiKey}`);

    assert.equal(logEntries.length, 1);
    const parsed = JSON.parse(logEntries[0]);
    assert.equal(parsed.level, 'info');
    assert.ok(!parsed.message.includes(privateKey), 'Private key must be redacted');
    assert.ok(!parsed.message.includes(apiKey), 'API key must be redacted');
    assert.ok(!parsed.message.includes(bearerToken), 'Bearer token must be redacted');
    assert.ok(parsed.message.includes('[REDACTED_SECRET]'), 'Redaction placeholder must be present');
  });

  test('injects correlation request IDs and environment tags', () => {
    const logEntries: string[] = [];
    const testLogger = new StructuredLogger({
      logLevel: 'info',
      logFormat: 'json',
      destination: (raw: string) => logEntries.push(raw),
    });

    const reqLogger = testLogger.child({ requestId: 'req-test-uuid-999', userId: 'analyst-1' });
    reqLogger.warn('Suspicious EVM execution trace encountered', { gasUsed: 450000 });

    assert.equal(logEntries.length, 1);
    const parsed = JSON.parse(logEntries[0]);
    assert.equal(parsed.level, 'warn');
    assert.equal(parsed.requestId, 'req-test-uuid-999');
    assert.equal(parsed.userId, 'analyst-1');
    assert.equal(parsed.gasUsed, 450000);
  });
});

describe('3. Core Security Engine Diagnostics & Fuzzer', () => {
  test('parses standard and vulnerable Solidity contracts into AST and computes metrics', () => {
    const contractCode = `
      // SPDX-License-Identifier: MIT
      pragma solidity ^0.8.20;

      contract Vault {
        mapping(address => uint256) public balances;

        function deposit() external payable {
          balances[msg.sender] += msg.value;
        }

        function withdraw() external {
          uint256 bal = balances[msg.sender];
          require(bal > 0, "No balance");
          (bool s, ) = msg.sender.call{value: bal}("");
          require(s, "Failed");
          balances[msg.sender] = 0;
        }
      }
    `;

    const { metrics, ruleVulnerabilities } = analyzeSolidityAST(contractCode);
    assert.ok(metrics.totalLines > 0, 'Total lines must be greater than zero');
    assert.equal(metrics.contractName, 'Vault', 'Should detect Vault contract name');
    assert.ok(metrics.functionCount >= 2, 'Should detect at least 2 functions');
    assert.ok(ruleVulnerabilities.length > 0, 'Should detect reentrancy finding due to state update after external call');
  });

  test('EVM sandbox fuzzer executes simulated exploit attempts and invariant checks', () => {
    const contractCode = `
      pragma solidity ^0.8.0;
      contract Token {
        mapping(address => uint) balances;
        function transfer(address to, uint amount) public {
          balances[msg.sender] -= amount;
          balances[to] += amount;
        }
      }
    `;

    const { fuzzingResult, evmState } = runFuzzingAndEvmSimulation(contractCode);
    assert.ok(fuzzingResult.invariantsTested > 0, 'Should test at least one invariant');
    assert.ok(fuzzingResult.sequencesExecuted > 0, 'Should execute fuzzer sequences');
    assert.ok(Array.isArray(fuzzingResult.trace), 'Trace logs must be an array');
    assert.equal(typeof fuzzingResult.exploitFeasible, 'boolean');
    assert.ok(evmState.contractAddress, 'EVM state contract address must exist');
  });
});
