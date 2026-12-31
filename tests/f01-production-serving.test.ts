import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, type ChildProcess } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import net from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PROJECT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SERVER_ENTRY = path.join(PROJECT_ROOT, 'dist', 'server.js');
const STARTUP_TIMEOUT_MS = 20_000;
const REQUEST_TIMEOUT_MS = 5_000;
const SHUTDOWN_TIMEOUT_MS = 5_000;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function getAvailablePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      if (!address || typeof address === 'string') {
        server.close();
        reject(new Error('Could not allocate an ephemeral TCP port'));
        return;
      }
      const { port } = address;
      server.close((error) => {
        if (error) {
          reject(error);
        } else {
          resolve(port);
        }
      });
    });
  });
}

async function waitForExit(exitPromise: Promise<void>, timeoutMs: number): Promise<boolean> {
  let timer: NodeJS.Timeout | undefined;
  try {
    return await Promise.race([
      exitPromise.then(() => true),
      new Promise<boolean>((resolve) => {
        timer = setTimeout(() => resolve(false), timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function stopChild(child: ChildProcess, exited: Promise<void>): Promise<void> {
  if (child.exitCode !== null || child.signalCode !== null) {
    await waitForExit(exited, SHUTDOWN_TIMEOUT_MS);
    return;
  }

  child.kill('SIGTERM');
  if (await waitForExit(exited, SHUTDOWN_TIMEOUT_MS)) {
    return;
  }

  child.kill('SIGKILL');
  if (await waitForExit(exited, SHUTDOWN_TIMEOUT_MS)) {
    return;
  }

  throw new Error('Timed out waiting for the built server process to terminate');
}

interface BuiltServerHandle {
  baseUrl: string;
  diagnostics: () => string;
  stop: () => Promise<void>;
}

async function startBuiltServer(
  cwd: string,
  envOverrides: Record<string, string | undefined>,
): Promise<BuiltServerHandle> {
  const port = await getAvailablePort();
  const childEnv: NodeJS.ProcessEnv = { ...process.env, PORT: String(port) };
  for (const [key, value] of Object.entries(envOverrides)) {
    if (value === undefined) {
      delete childEnv[key];
    } else {
      childEnv[key] = value;
    }
  }

  const child = spawn(process.execPath, [SERVER_ENTRY], {
    cwd,
    env: childEnv,
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  let stdout = '';
  let stderr = '';
  let childError: Error | undefined;

  child.stdout?.on('data', (chunk: Buffer) => {
    stdout += chunk.toString();
  });
  child.stderr?.on('data', (chunk: Buffer) => {
    stderr += chunk.toString();
  });
  child.on('error', (error) => {
    childError = error;
  });

  const exited = new Promise<void>((resolve) => {
    child.once('exit', () => resolve());
    child.once('error', () => resolve());
  });

  const diagnostics = () => `stdout:\n${stdout}\nstderr:\n${stderr}`;
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    let ready = false;
    const startupDeadline = Date.now() + STARTUP_TIMEOUT_MS;

    while (Date.now() < startupDeadline) {
      if (childError) {
        throw new Error(`Failed to start built server: ${childError.message}\n${diagnostics()}`);
      }
      if (child.exitCode !== null || child.signalCode !== null) {
        throw new Error(
          `Built server exited before becoming ready (code=${child.exitCode}, signal=${child.signalCode})\n${diagnostics()}`
        );
      }

      try {
        const healthResponse = await fetch(`${baseUrl}/api/health/live`, {
          signal: AbortSignal.timeout(1_000),
        });
        await healthResponse.body?.cancel();
        if (healthResponse.status === 200) {
          ready = true;
          break;
        }
      } catch {
        // Server is not accepting connections yet.
      }

      await delay(100);
    }

    if (!ready) {
      throw new Error(`Built server did not become ready within ${STARTUP_TIMEOUT_MS}ms\n${diagnostics()}`);
    }
  } catch (error) {
    await stopChild(child, exited);
    throw error;
  }

  return {
    baseUrl,
    diagnostics,
    stop: () => stopChild(child, exited),
  };
}

function createIsolatedDist(): string {
  const isolatedCwd = mkdtempSync(path.join(tmpdir(), 'f01-frontend-readiness-'));
  try {
    cpSync(path.join(PROJECT_ROOT, 'dist'), path.join(isolatedCwd, 'dist'), { recursive: true });
  } catch (error) {
    rmSync(isolatedCwd, { recursive: true, force: true });
    throw error;
  }
  return isolatedCwd;
}

function findRequiredLocalAsset(isolatedCwd: string, kind: 'javascript' | 'css'): string {
  const distDir = path.join(isolatedCwd, 'dist');
  const indexHtml = readFileSync(path.join(distDir, 'index.html'), 'utf8');
  const pattern =
    kind === 'javascript'
      ? /<script\b[^>]*\bsrc\s*=\s*["']([^"']+)["'][^>]*>/gi
      : /<link\b(?=[^>]*\brel\s*=\s*["'][^"']*\bstylesheet\b[^"']*["'])[^>]*\bhref\s*=\s*["']([^"']+)["'][^>]*>/gi;
  const reference = [...indexHtml.matchAll(pattern)]
    .map((match) => match[1].trim())
    .find(
      (candidate) =>
        candidate && !candidate.startsWith('//') && !/^[a-zA-Z][a-zA-Z\d+.-]*:/.test(candidate),
    );
  assert.ok(reference, `Built dist/index.html should reference a local ${kind} asset`);
  const assetPath = path.join(
    distDir,
    decodeURIComponent(reference.split(/[?#]/)[0]).replace(/^\/+/, ''),
  );
  assert.ok(existsSync(assetPath), `${kind} asset should exist in the copied dist directory`);
  return assetPath;
}

interface ReadinessResult {
  status: number;
  body: {
    status?: unknown;
    reason?: unknown;
    checks?: { frontend?: unknown };
  };
}

async function fetchReadiness(server: BuiltServerHandle): Promise<ReadinessResult> {
  const response = await fetch(`${server.baseUrl}/api/health/ready`, {
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  return {
    status: response.status,
    body: (await response.json()) as ReadinessResult['body'],
  };
}

async function assertLivenessAlive(server: BuiltServerHandle): Promise<void> {
  const liveResponse = await fetch(`${server.baseUrl}/api/health/live`, {
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  const liveBody = (await liveResponse.json()) as { status?: unknown };
  assert.equal(liveResponse.status, 200, 'GET /api/health/live should remain HTTP 200');
  assert.equal(liveBody.status, 'alive', 'GET /api/health/live should report alive');
}

test('production APP_ENV serves SPA HTML when NODE_ENV is unset', { timeout: 45_000 }, async () => {
  assert.ok(existsSync(SERVER_ENTRY), 'dist/server.js is required; run npm run build before npm test');

  let server: BuiltServerHandle | undefined;
  try {
    server = await startBuiltServer(PROJECT_ROOT, {
      APP_ENV: 'production',
      NODE_ENV: undefined,
    });

    const configResponse = await fetch(`${server.baseUrl}/api/config`, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    assert.equal(configResponse.status, 200, 'GET /api/config should return HTTP 200');
    const configBody = (await configResponse.json()) as { env?: unknown };
    assert.equal(configBody.env, 'production', 'GET /api/config should report APP_ENV=production');

    const readyResponse = await fetch(`${server.baseUrl}/api/health/ready`, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    assert.equal(readyResponse.status, 200, 'GET /api/health/ready should return HTTP 200 when artifacts exist');
    const readyBody = (await readyResponse.json()) as { status?: unknown };
    assert.equal(readyBody.status, 'ready', 'GET /api/health/ready should report ready when artifacts exist');

    const sourceResponse = await fetch(`${server.baseUrl}/src/main.tsx`, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    const sourceBody = await sourceResponse.text();
    const contentType = sourceResponse.headers.get('content-type') ?? '';

    assert.equal(sourceResponse.status, 200, 'Production SPA fallback should return HTML with HTTP 200');
    assert.match(contentType, /^text\/html\b/i, 'GET /src/main.tsx should return text/html');
    assert.ok(/<!doctype html>/i.test(sourceBody), 'SPA fallback response should contain an HTML document');
    assert.match(sourceBody, /<html[\s>]/i, 'SPA fallback response should include an html element');
    assert.match(sourceBody, /<div id="root">\s*<\/div>/i, 'SPA fallback response should include the SPA root element');
    assert.doesNotMatch(sourceBody, /^\s*(?:import|export)\s/m, 'Response should not be Vite-transformed JavaScript');
  } finally {
    if (server) {
      await server.stop();
    }
  }
});

test(
  'readiness reports not-ready while liveness stays alive when production frontend artifacts are missing',
  { timeout: 45_000 },
  async () => {
    assert.ok(existsSync(SERVER_ENTRY), 'dist/server.js is required; run npm run build before npm test');

    const isolatedCwd = mkdtempSync(path.join(tmpdir(), 'f01-missing-frontend-'));
    let server: BuiltServerHandle | undefined;
    try {
      server = await startBuiltServer(isolatedCwd, {
        APP_ENV: 'production',
        NODE_ENV: undefined,
      });

      await assertLivenessAlive(server);

      const ready = await fetchReadiness(server);
      assert.equal(ready.status, 503, 'GET /api/health/ready should return HTTP 503 without frontend artifacts');
      assert.equal(ready.body.status, 'not-ready', 'GET /api/health/ready should report not-ready');
      assert.match(
        String(ready.body.reason ?? ''),
        /Frontend build artifact dist\/index\.html/i,
        'Readiness failure should identify the missing frontend build artifact',
      );
      assert.equal(ready.body.checks?.frontend, 'missing-artifacts');

      const pageResponse = await fetch(`${server.baseUrl}/`, {
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      await pageResponse.body?.cancel();
      assert.equal(pageResponse.status, 500, 'Static page requests should still fail without frontend artifacts');
    } finally {
      try {
        if (server) {
          await server.stop();
        }
      } finally {
        rmSync(isolatedCwd, { recursive: true, force: true });
      }
    }
  },
);

test(
  'readiness reports not-ready when a required JavaScript asset is missing',
  { timeout: 45_000 },
  async () => {
    assert.ok(existsSync(SERVER_ENTRY), 'dist/server.js is required; run npm run build before npm test');

    const isolatedCwd = createIsolatedDist();
    let server: BuiltServerHandle | undefined;
    try {
      const javascriptAssetPath = findRequiredLocalAsset(isolatedCwd, 'javascript');
      rmSync(javascriptAssetPath);
      const expectedAssetPath = path.relative(isolatedCwd, javascriptAssetPath).split(path.sep).join('/');

      server = await startBuiltServer(isolatedCwd, {
        APP_ENV: 'production',
        NODE_ENV: undefined,
      });

      await assertLivenessAlive(server);

      const ready = await fetchReadiness(server);
      assert.equal(ready.status, 503, 'GET /api/health/ready should return HTTP 503 when a JS asset is missing');
      assert.equal(ready.body.status, 'not-ready', 'GET /api/health/ready should report not-ready');
      const reason = String(ready.body.reason ?? '');
      assert.match(reason, /missing or unreadable/i, 'Readiness failure should explain the missing asset');
      assert.ok(
        reason.includes(expectedAssetPath),
        `Readiness failure should identify ${expectedAssetPath}, received: ${reason}`,
      );
      assert.equal(ready.body.checks?.frontend, 'missing-artifacts');
    } finally {
      try {
        if (server) {
          await server.stop();
        }
      } finally {
        rmSync(isolatedCwd, { recursive: true, force: true });
      }
    }
  },
);

test(
  'readiness reports not-ready when a required CSS asset is missing',
  { timeout: 45_000 },
  async () => {
    assert.ok(existsSync(SERVER_ENTRY), 'dist/server.js is required; run npm run build before npm test');

    const isolatedCwd = createIsolatedDist();
    let server: BuiltServerHandle | undefined;
    try {
      const stylesheetAssetPath = findRequiredLocalAsset(isolatedCwd, 'css');
      rmSync(stylesheetAssetPath);
      const expectedAssetPath = path.relative(isolatedCwd, stylesheetAssetPath).split(path.sep).join('/');

      server = await startBuiltServer(isolatedCwd, {
        APP_ENV: 'production',
        NODE_ENV: undefined,
      });

      await assertLivenessAlive(server);

      const ready = await fetchReadiness(server);
      assert.equal(ready.status, 503, 'GET /api/health/ready should return HTTP 503 when a CSS asset is missing');
      assert.equal(ready.body.status, 'not-ready', 'GET /api/health/ready should report not-ready');
      const reason = String(ready.body.reason ?? '');
      assert.match(reason, /missing or unreadable/i, 'Readiness failure should explain the missing asset');
      assert.ok(
        reason.includes(expectedAssetPath),
        `Readiness failure should identify ${expectedAssetPath}, received: ${reason}`,
      );
      assert.equal(ready.body.checks?.frontend, 'missing-artifacts');
    } finally {
      try {
        if (server) {
          await server.stop();
        }
      } finally {
        rmSync(isolatedCwd, { recursive: true, force: true });
      }
    }
  },
);

test(
  'readiness succeeds again after all required frontend assets are restored',
  { timeout: 45_000 },
  async () => {
    assert.ok(existsSync(SERVER_ENTRY), 'dist/server.js is required; run npm run build before npm test');

    const isolatedCwd = createIsolatedDist();
    let server: BuiltServerHandle | undefined;
    try {
      const javascriptAssetPath = findRequiredLocalAsset(isolatedCwd, 'javascript');
      const stylesheetAssetPath = findRequiredLocalAsset(isolatedCwd, 'css');
      const javascriptAsset = readFileSync(javascriptAssetPath);
      const stylesheetAsset = readFileSync(stylesheetAssetPath);

      rmSync(javascriptAssetPath);
      rmSync(stylesheetAssetPath);

      server = await startBuiltServer(isolatedCwd, {
        APP_ENV: 'production',
        NODE_ENV: undefined,
      });

      const notReady = await fetchReadiness(server);
      assert.equal(notReady.status, 503, 'GET /api/health/ready should return HTTP 503 while assets are missing');
      assert.equal(notReady.body.status, 'not-ready', 'GET /api/health/ready should report not-ready');
      assert.equal(notReady.body.checks?.frontend, 'missing-artifacts');

      writeFileSync(javascriptAssetPath, javascriptAsset);
      writeFileSync(stylesheetAssetPath, stylesheetAsset);

      const ready = await fetchReadiness(server);
      assert.equal(ready.status, 200, 'GET /api/health/ready should return HTTP 200 once assets are restored');
      assert.equal(ready.body.status, 'ready', 'GET /api/health/ready should report ready once assets are restored');
    } finally {
      try {
        if (server) {
          await server.stop();
        }
      } finally {
        rmSync(isolatedCwd, { recursive: true, force: true });
      }
    }
  },
);

test(
  'readiness reports ready for a valid generated Vite document with actual assets',
  { timeout: 45_000 },
  async () => {
    assert.ok(existsSync(SERVER_ENTRY), 'dist/server.js is required; run npm run build before npm test');

    const isolatedCwd = createIsolatedDist();
    let server: BuiltServerHandle | undefined;
    try {
      server = await startBuiltServer(isolatedCwd, {
        APP_ENV: 'production',
        NODE_ENV: undefined,
      });

      await assertLivenessAlive(server);

      const ready = await fetchReadiness(server);
      assert.equal(ready.status, 200, 'GET /api/health/ready should return HTTP 200 for a valid built document');
      assert.equal(ready.body.status, 'ready', 'GET /api/health/ready should report ready for a valid built document');
    } finally {
      try {
        if (server) {
          await server.stop();
        }
      } finally {
        rmSync(isolatedCwd, { recursive: true, force: true });
      }
    }
  },
);

test(
  'readiness ignores commented-out nonexistent asset references in production index.html',
  { timeout: 45_000 },
  async () => {
    assert.ok(existsSync(SERVER_ENTRY), 'dist/server.js is required; run npm run build before npm test');

    const isolatedCwd = createIsolatedDist();
    let server: BuiltServerHandle | undefined;
    try {
      const indexPath = path.join(isolatedCwd, 'dist', 'index.html');
      const indexHtml = readFileSync(indexPath, 'utf8');
      const commentedReferences = [
        '<!--',
        '  <script type="module" src="/assets/commented-out-entry.js"></script>',
        '  <link rel="stylesheet" href="/assets/commented-out-style.css">',
        '-->',
      ].join('\n');
      assert.match(indexHtml, /<\/head>/i, 'Built dist/index.html should include a closing head tag');
      writeFileSync(indexPath, indexHtml.replace(/<\/head>/i, `${commentedReferences}\n</head>`));

      server = await startBuiltServer(isolatedCwd, {
        APP_ENV: 'production',
        NODE_ENV: undefined,
      });

      await assertLivenessAlive(server);

      const ready = await fetchReadiness(server);
      assert.equal(ready.status, 200, 'Commented-out asset references should not fail readiness');
      assert.equal(ready.body.status, 'ready', 'Readiness should remain ready when commented references are ignored');
    } finally {
      try {
        if (server) {
          await server.stop();
        }
      } finally {
        rmSync(isolatedCwd, { recursive: true, force: true });
      }
    }
  },
);

test(
  'readiness reports not-ready when production index.html is empty',
  { timeout: 45_000 },
  async () => {
    assert.ok(existsSync(SERVER_ENTRY), 'dist/server.js is required; run npm run build before npm test');

    const isolatedCwd = createIsolatedDist();
    let server: BuiltServerHandle | undefined;
    try {
      writeFileSync(path.join(isolatedCwd, 'dist', 'index.html'), '');

      server = await startBuiltServer(isolatedCwd, {
        APP_ENV: 'production',
        NODE_ENV: undefined,
      });

      await assertLivenessAlive(server);

      const ready = await fetchReadiness(server);
      assert.equal(ready.status, 503, 'GET /api/health/ready should return HTTP 503 for an empty index.html');
      assert.equal(ready.body.status, 'not-ready', 'GET /api/health/ready should report not-ready for empty HTML');
      assert.match(
        String(ready.body.reason ?? ''),
        /generated SPA document/i,
        'Readiness failure should explain that the document is not a valid generated SPA document',
      );
      assert.equal(ready.body.checks?.frontend, 'missing-artifacts');
    } finally {
      try {
        if (server) {
          await server.stop();
        }
      } finally {
        rmSync(isolatedCwd, { recursive: true, force: true });
      }
    }
  },
);

test(
  'readiness reports not-ready when production index.html has no local JavaScript entrypoint',
  { timeout: 45_000 },
  async () => {
    assert.ok(existsSync(SERVER_ENTRY), 'dist/server.js is required; run npm run build before npm test');

    const isolatedCwd = createIsolatedDist();
    let server: BuiltServerHandle | undefined;
    try {
      const indexPath = path.join(isolatedCwd, 'dist', 'index.html');
      const indexHtml = readFileSync(indexPath, 'utf8');
      const withoutScripts = indexHtml.replace(/<script\b[^>]*\bsrc\s*=\s*["'][^"']+["'][^>]*>\s*<\/script>/gi, '');
      assert.notEqual(withoutScripts, indexHtml, 'Built dist/index.html should include a local script tag');
      writeFileSync(indexPath, withoutScripts);

      server = await startBuiltServer(isolatedCwd, {
        APP_ENV: 'production',
        NODE_ENV: undefined,
      });

      await assertLivenessAlive(server);

      const ready = await fetchReadiness(server);
      assert.equal(
        ready.status,
        503,
        'GET /api/health/ready should return HTTP 503 without a local JavaScript entrypoint',
      );
      assert.equal(ready.body.status, 'not-ready', 'GET /api/health/ready should report not-ready without a JS entrypoint');
      assert.match(
        String(ready.body.reason ?? ''),
        /local JavaScript entrypoint/i,
        'Readiness failure should explain that the local JavaScript entrypoint is missing',
      );
      assert.equal(ready.body.checks?.frontend, 'missing-artifacts');
    } finally {
      try {
        if (server) {
          await server.stop();
        }
      } finally {
        rmSync(isolatedCwd, { recursive: true, force: true });
      }
    }
  },
);

test(
  'readiness reports not-ready for truncated production index.html markup',
  { timeout: 45_000 },
  async () => {
    assert.ok(existsSync(SERVER_ENTRY), 'dist/server.js is required; run npm run build before npm test');

    const isolatedCwd = createIsolatedDist();
    let server: BuiltServerHandle | undefined;
    try {
      const indexPath = path.join(isolatedCwd, 'dist', 'index.html');
      const indexHtml = readFileSync(indexPath, 'utf8');
      const bodyCloseIndex = indexHtml.toLowerCase().lastIndexOf('</body>');
      assert.ok(bodyCloseIndex > 0, 'Built dist/index.html should include a closing body tag');
      writeFileSync(indexPath, indexHtml.slice(0, bodyCloseIndex));

      server = await startBuiltServer(isolatedCwd, {
        APP_ENV: 'production',
        NODE_ENV: undefined,
      });

      await assertLivenessAlive(server);

      const ready = await fetchReadiness(server);
      assert.equal(ready.status, 503, 'GET /api/health/ready should return HTTP 503 for truncated HTML markup');
      assert.equal(ready.body.status, 'not-ready', 'GET /api/health/ready should report not-ready for truncated HTML');
      assert.match(
        String(ready.body.reason ?? ''),
        /generated SPA document/i,
        'Readiness failure should explain that the truncated document is not a valid generated SPA document',
      );
      assert.equal(ready.body.checks?.frontend, 'missing-artifacts');
    } finally {
      try {
        if (server) {
          await server.stop();
        }
      } finally {
        rmSync(isolatedCwd, { recursive: true, force: true });
      }
    }
  },
);
